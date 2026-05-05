require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');

const apiRoutes = require('./routes/api');
const db = require('./config/database');

const app = express();

// ================= Middleware =================
app.use(helmet());
app.use(express.json());
app.use(morgan('dev'));

// ✅ UPDATED CORS — allows Android app + web
app.use(cors({
    origin: function (origin, callback) {
        // Allow requests with no origin (Android WebView, Postman, mobile apps)
        if (!origin) return callback(null, true);

        const allowedOrigins = process.env.CORS_ORIGIN
            ? process.env.CORS_ORIGIN.split(',')
            : [];

        if (allowedOrigins.indexOf(origin) !== -1) {
            return callback(null, true);
        }

        // Allow all for development — restrict in production
        return callback(null, true);
    },
    credentials: true
}));

const limiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 100
});
app.use(limiter);

// ================= Routes =================
app.use('/api', apiRoutes);

app.get('/', (req, res) => {
    res.send('SeniorConnect Backend Running');
});

// ================= Start Server =================
const PORT = process.env.PORT || 5000;

db.getConnection()
    .then(connection => {
        console.log('✅ MySQL Database connected successfully');
        connection.release();

        // ✅ Listen on 0.0.0.0 so Android devices on same WiFi can connect
        app.listen(PORT, '0.0.0.0', () => {
            console.log('══════════════════════════════════════');
            console.log('🚀 Server running on http://0.0.0.0:' + PORT);
            console.log('══════════════════════════════════════');
        });
    })
    .catch(err => {
        console.error('❌ Database connection failed:', err.message);
        process.exit(1);
    });