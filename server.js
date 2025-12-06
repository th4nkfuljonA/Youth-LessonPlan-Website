const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const cors = require('cors');

const app = express();
const PORT = 8000;

// Create uploads directory if it doesn't exist
const uploadsDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
}

// Create data directory for lesson plans
const dataDir = path.join(__dirname, 'data');
if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
}

const lessonsFile = path.join(dataDir, 'lessons.json');

// Helper function to read lessons from file
function readLessons() {
    try {
        if (fs.existsSync(lessonsFile)) {
            const data = fs.readFileSync(lessonsFile, 'utf8');
            return JSON.parse(data);
        }
    } catch (error) {
        console.error('Error reading lessons:', error);
    }
    return [];
}

// Helper function to write lessons to file
function writeLessons(lessons) {
    try {
        fs.writeFileSync(lessonsFile, JSON.stringify(lessons, null, 2), 'utf8');
        return true;
    } catch (error) {
        console.error('Error writing lessons:', error);
        return false;
    }
}

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static(__dirname));
app.use('/uploads', express.static(uploadsDir));

// Configure multer for PDF uploads
const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        cb(null, uploadsDir);
    },
    filename: function (req, file, cb) {
        // Keep original filename with timestamp to avoid conflicts
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        const ext = path.extname(file.originalname);
        const name = path.basename(file.originalname, ext);
        cb(null, name + '-' + uniqueSuffix + ext);
    }
});

const upload = multer({
    storage: storage,
    fileFilter: function (req, file, cb) {
        if (file.mimetype === 'application/pdf') {
            cb(null, true);
        } else {
            cb(new Error('Only PDF files are allowed!'), false);
        }
    },
    limits: {
        fileSize: 50 * 1024 * 1024 // 50MB limit
    }
});

// Routes

// Get all uploaded PDFs
app.get('/api/pdfs', (req, res) => {
    try {
        const files = fs.readdirSync(uploadsDir)
            .filter(file => file.endsWith('.pdf'))
            .map(file => {
                const filePath = path.join(uploadsDir, file);
                const stats = fs.statSync(filePath);
                return {
                    filename: file,
                    url: `/uploads/${file}`,
                    fullUrl: `http://localhost:${PORT}/uploads/${file}`,
                    size: stats.size,
                    uploadedAt: stats.birthtime
                };
            })
            .sort((a, b) => b.uploadedAt - a.uploadedAt);
        
        res.json({ success: true, files });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

// Get a specific PDF by filename
app.get('/api/pdfs/:filename', (req, res) => {
    const filename = req.params.filename;
    const filePath = path.join(uploadsDir, filename);
    
    if (fs.existsSync(filePath) && filename.endsWith('.pdf')) {
        res.sendFile(filePath);
    } else {
        res.status(404).json({ success: false, error: 'PDF not found' });
    }
});

// Upload PDF
app.post('/api/upload-pdf', upload.single('pdf'), (req, res) => {
    if (!req.file) {
        return res.status(400).json({ success: false, error: 'No PDF file uploaded' });
    }
    
    res.json({
        success: true,
        message: 'PDF uploaded successfully',
        file: {
            filename: req.file.filename,
            originalName: req.file.originalname,
            url: `/uploads/${req.file.filename}`,
            fullUrl: `http://localhost:${PORT}/uploads/${req.file.filename}`,
            size: req.file.size
        }
    });
});

// Delete PDF
app.delete('/api/pdfs/:filename', (req, res) => {
    const filename = req.params.filename;
    const filePath = path.join(uploadsDir, filename);
    
    if (fs.existsSync(filePath) && filename.endsWith('.pdf')) {
        fs.unlinkSync(filePath);
        res.json({ success: true, message: 'PDF deleted successfully' });
    } else {
        res.status(404).json({ success: false, error: 'PDF not found' });
    }
});

// Health check endpoint for N8N
app.get('/api/health', (req, res) => {
    res.json({ 
        success: true, 
        message: 'Lesson Plans API is running',
        timestamp: new Date().toISOString()
    });
});

// N8N Webhook endpoint - receives lesson plans from N8N
app.post('/api/webhook/n8n', (req, res) => {
    try {
        const data = req.body;
        
        // Validate required fields
        if (!data.title) {
            return res.status(400).json({ 
                success: false, 
                error: 'Missing required field: title' 
            });
        }
        
        // Create lesson plan object
        const lesson = {
            id: data.id || Date.now().toString(),
            title: data.title,
            date: data.date || new Date().toISOString().split('T')[0],
            summary: data.summary || data.summaryText || '',
            image: data.image || data.imageUrl || '',
            googleDoc: data.googleDoc || data.docUrl || data.googleDocUrl || '',
            googleSheet: data.googleSheet || data.sheetUrl || data.googleSheetUrl || '',
            createdAt: data.createdAt || new Date().toISOString(),
            updatedAt: new Date().toISOString(),
            source: 'n8n-webhook'
        };
        
        // Read existing lessons
        const lessons = readLessons();
        
        // Check if lesson with same ID exists, update it, otherwise add new
        const existingIndex = lessons.findIndex(l => l.id === lesson.id);
        if (existingIndex >= 0) {
            lessons[existingIndex] = { ...lessons[existingIndex], ...lesson, updatedAt: new Date().toISOString() };
        } else {
            lessons.unshift(lesson);
        }
        
        // Save to file
        if (writeLessons(lessons)) {
            res.json({
                success: true,
                message: 'Lesson plan received and saved successfully',
                lesson: lesson,
                totalLessons: lessons.length
            });
        } else {
            res.status(500).json({
                success: false,
                error: 'Failed to save lesson plan'
            });
        }
    } catch (error) {
        console.error('Webhook error:', error);
        res.status(500).json({
            success: false,
            error: error.message || 'Internal server error'
        });
    }
});

// Get all lesson plans
app.get('/api/lessons', (req, res) => {
    try {
        const lessons = readLessons();
        res.json({ success: true, lessons });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

// Get a specific lesson plan
app.get('/api/lessons/:id', (req, res) => {
    try {
        const lessons = readLessons();
        const lesson = lessons.find(l => l.id === req.params.id);
        
        if (lesson) {
            res.json({ success: true, lesson });
        } else {
            res.status(404).json({ success: false, error: 'Lesson plan not found' });
        }
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

// Create or update a lesson plan
app.post('/api/lessons', (req, res) => {
    try {
        const data = req.body;
        
        if (!data.title || !data.date) {
            return res.status(400).json({ 
                success: false, 
                error: 'Missing required fields: title and date' 
            });
        }
        
        const lesson = {
            id: data.id || Date.now().toString(),
            title: data.title,
            date: data.date,
            summary: data.summary || '',
            image: data.image || '',
            googleDoc: data.googleDoc || '',
            googleSheet: data.googleSheet || '',
            createdAt: data.createdAt || new Date().toISOString(),
            updatedAt: new Date().toISOString()
        };
        
        const lessons = readLessons();
        const existingIndex = lessons.findIndex(l => l.id === lesson.id);
        
        if (existingIndex >= 0) {
            lessons[existingIndex] = { ...lessons[existingIndex], ...lesson, updatedAt: new Date().toISOString() };
        } else {
            lessons.unshift(lesson);
        }
        
        if (writeLessons(lessons)) {
            res.json({ success: true, lesson });
        } else {
            res.status(500).json({ success: false, error: 'Failed to save lesson plan' });
        }
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

// Delete a lesson plan
app.delete('/api/lessons/:id', (req, res) => {
    try {
        const lessons = readLessons();
        const filtered = lessons.filter(l => l.id !== req.params.id);
        
        if (filtered.length === lessons.length) {
            return res.status(404).json({ success: false, error: 'Lesson plan not found' });
        }
        
        if (writeLessons(filtered)) {
            res.json({ success: true, message: 'Lesson plan deleted successfully' });
        } else {
            res.status(500).json({ success: false, error: 'Failed to delete lesson plan' });
        }
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

// Start server
app.listen(PORT, () => {
    console.log('========================================');
    console.log('  Lesson Plans Server Running');
    console.log('========================================');
    console.log(`Server: http://localhost:${PORT}`);
    console.log(`API: http://localhost:${PORT}/api`);
    console.log(`PDFs: http://localhost:${PORT}/uploads/`);
    console.log('');
    console.log('Endpoints:');
    console.log(`  GET  /api/pdfs - List all PDFs`);
    console.log(`  GET  /api/pdfs/:filename - Download specific PDF`);
    console.log(`  POST /api/upload-pdf - Upload PDF`);
    console.log(`  DELETE /api/pdfs/:filename - Delete PDF`);
    console.log(`  GET  /api/health - Health check`);
    console.log('');
    console.log('Lesson Plan Endpoints:');
    console.log(`  GET  /api/lessons - Get all lesson plans`);
    console.log(`  GET  /api/lessons/:id - Get specific lesson plan`);
    console.log(`  POST /api/lessons - Create/update lesson plan`);
    console.log(`  DELETE /api/lessons/:id - Delete lesson plan`);
    console.log('');
    console.log('N8N Webhook:');
    console.log(`  POST /api/webhook/n8n - Receive lesson plans from N8N`);
    console.log(`  Webhook URL: http://localhost:${PORT}/api/webhook/n8n`);
    console.log('');
    console.log('Press Ctrl+C to stop the server');
    console.log('========================================');
});

