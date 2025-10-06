import { randomBytes } from 'crypto';
import { createWriteStream, existsSync, unlinkSync, mkdirSync } from 'fs';
import { join } from 'path';

export interface UploadedFile {
    id: string;
    originalName: string;
    filename: string;
    path: string;
    size: number;
    mimetype: string;
    uploadTime: number;
    metadata: Record<string, any>;
}

export class UploadManager {
    private uploads: Map<string, UploadedFile> = new Map();
    private uploadDir: string;

    constructor(uploadDir: string = './uploads') {
        this.uploadDir = uploadDir;
        if (!existsSync(this.uploadDir)) {
            mkdirSync(this.uploadDir, { recursive: true });
        }
    }

    async handleUpload(file: any, metadata: Record<string, any> = {}): Promise<UploadedFile> {
        const fileId = this.generateFileId();
        const filename = `${fileId}_${file.originalname}`;
        const filepath = join(this.uploadDir, filename);

        return new Promise((resolve, reject) => {
            const writeStream = createWriteStream(filepath);

            writeStream.write(file.buffer);
            writeStream.end();

            writeStream.on('finish', () => {
                const uploadedFile: UploadedFile = {
                    id: fileId,
                    originalName: file.originalname,
                    filename,
                    path: filepath,
                    size: file.size,
                    mimetype: file.mimetype,
                    uploadTime: Date.now(),
                    metadata
                };

                this.uploads.set(fileId, uploadedFile);
                resolve(uploadedFile);
            });

            writeStream.on('error', (error) => {
                reject(error);
            });
        });
    }

    getFile(fileId: string): UploadedFile | undefined {
        return this.uploads.get(fileId);
    }

    deleteFile(fileId: string): boolean {
        const file = this.uploads.get(fileId);
        if (file && existsSync(file.path)) {
            try {
                unlinkSync(file.path);
            } catch (error) {
                console.error('Error deleting file:', error);
            }
        }
        return this.uploads.delete(fileId);
    }

    cleanupExpiredFiles(maxAge: number = 24 * 60 * 60 * 1000): void {
        const now = Date.now();
        for (const [fileId, file] of this.uploads.entries()) {
            if (now - file.uploadTime > maxAge) {
                this.deleteFile(fileId);
            }
        }
    }

    private generateFileId(): string {
        return randomBytes(8).toString('hex');
    }
}