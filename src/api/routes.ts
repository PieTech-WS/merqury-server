import { Router } from 'express';
import multer from 'multer';
import { AdapterManager } from '../core/AdapterManager';
import { RequestProcessor } from '../core/RequestProcessor';
import { UploadManager } from '../core/UploadManager';
import { UnifiedRequest } from '../types';

export function createApiRoutes(adapterManager: AdapterManager): Router {
    const router = Router();
    const uploadManager = new UploadManager();
    const upload = multer({
        storage: multer.memoryStorage(),
        limits: {
            fileSize: 10 * 1024 * 1024,
        }
    });

    router.post('/upload/:type', upload.single('file'), async (req, res) => {
        try {
            const { type } = req.params;
            const { action, adapter, chat_id } = req.query;

            if (!req.file) {
                return res.json({
                    status: 'failed',
                    retcode: 400,
                    message: 'No file uploaded',
                    timestamp: Date.now()
                });
            }

            const uploadedFile = await uploadManager.handleUpload(req.file, {
                action,
                adapter,
                chat_id,
                type
            });

            if (action && adapter) {
                const originalRequest: UnifiedRequest = {
                    action: action as string,
                    params: {
                        ...req.body,
                        file: uploadedFile.path,
                        chat_id: chat_id || req.body.chat_id
                    },
                    adapter: adapter as string
                };

                const response = await adapterManager.routeRequest(originalRequest);
                uploadManager.deleteFile(uploadedFile.id);

                return res.json(response);
            }

            res.json({
                status: 'ok',
                retcode: 0,
                data: {
                    file_id: uploadedFile.id,
                    filename: uploadedFile.originalName,
                    size: uploadedFile.size,
                    message: 'File uploaded successfully'
                },
                timestamp: Date.now()
            });

        } catch (error: any) {
            res.json({
                status: 'failed',
                retcode: 1500,
                message: `Upload failed: ${error.message}`,
                timestamp: Date.now()
            });
        }
    });

    router.get('/upload/:fileId/status', (req, res) => {
        const { fileId } = req.params;
        const file = uploadManager.getFile(fileId);

        if (!file) {
            return res.json({
                status: 'failed',
                retcode: 1404,
                message: 'File not found',
                timestamp: Date.now()
            });
        }

        res.json({
            status: 'ok',
            retcode: 0,
            data: file,
            timestamp: Date.now()
        });
    });

    router.post('/api', async (req, res) => {
        try {
            const validation = RequestProcessor.validateRequest(req.body);
            if (!validation.valid) {
                return res.json({
                    status: 'failed',
                    retcode: 100,
                    message: validation.error,
                    timestamp: Date.now()
                });
            }

            const request: UnifiedRequest = RequestProcessor.normalizeRequest(req.body);
            const specialResponse = await RequestProcessor.handleSpecialActions(request, adapterManager);
            if (specialResponse) {
                return res.json(specialResponse);
            }

            const response = await adapterManager.routeRequest(request);
            res.json(response);

        } catch (error: any) {
            console.error('API request error:', error);
            res.json({
                status: 'failed',
                retcode: 1500,
                message: 'Internal server error',
                timestamp: Date.now()
            });
        }
    });

    router.get('/interceptors', (req, res) => {
        const interceptors = adapterManager.getInterceptorManager().getInterceptors();
        res.json({
            status: 'ok',
            retcode: 0,
            data: interceptors.map(i => ({
                name: i.name,
                priority: i.priority
            })),
            timestamp: Date.now()
        });
    });

    router.get('/status', (req, res) => {
        const status = adapterManager.getPlatformStatus();
        res.json({
            status: 'ok',
            retcode: 0,
            data: status,
            timestamp: Date.now()
        });
    });

    router.get('/health', (req, res) => {
        res.json({
            status: 'ok',
            retcode: 0,
            data: { status: 'healthy' },
            timestamp: Date.now()
        });
    });

    return router;
}