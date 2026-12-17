import express, { Request, Response, NextFunction } from 'express';

// Load & validate biến môi trường từ file .env
import env from './config/env.js';

// Import router chính (gom tất cả routes)
import router from './routes/index.js';

// Import kết nối database
import connectDB from './config/database.js';

// Import error handler & utils
import errorHandler from './middlewares/error.middleware.js';
import ApiError from './utils/ApiError.js';
import { sendSuccess } from './utils/ApiResponse.js';

const app = express();
const port = env.port;

// ========================
// Middlewares toàn cục
// ========================

// express.json() — cho phép đọc dữ liệu JSON từ body request
app.use(express.json());

// express.urlencoded() — cho phép đọc dữ liệu từ form HTML
app.use(express.urlencoded({ extended: true }));

// ========================
// Routes
// ========================

// Mount tất cả routes với prefix /api
app.use('/api', router);

// Route mặc định để kiểm tra server chạy chưa
app.get('/', (_req: Request, res: Response) => {
    sendSuccess(res, 200, 'NewsHub API is running! 🚀');
});

// ========================
// 404 Not Found Handler (đặt SAU routes, TRƯỚC errorHandler)
// ========================
app.use((req: Request, _res: Response, next: NextFunction) => {
    next(new ApiError(404, `Không tìm thấy đường dẫn: ${req.method} ${req.originalUrl}`));
});

// ========================
// Error Handler (phải đặt SAU tất cả routes)
// ========================
app.use(errorHandler);

// ========================
// Start server + Connect DB
// ========================
const startServer = async () => {
    // Kết nối MongoDB trước khi start server
    await connectDB();

    app.listen(port, () => {
        console.log(`Express is listening at http://localhost:${port}`);
    });
};

startServer();
