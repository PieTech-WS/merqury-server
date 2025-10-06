import { BaseAdapter } from '../BaseAdapter';
import { UnifiedRequest, UnifiedResponse, PlatformCapabilities } from '../../types';

export class HttpAdapter extends BaseAdapter {
    private messageStore: Map<string, any> = new Map();

    async connect(): Promise<void> {
        this.isConnected = true;
    }

    async disconnect(): Promise<void> {
        this.isConnected = false;
        this.messageStore.clear();
    }

    async handleRequest(request: UnifiedRequest): Promise<UnifiedResponse> {
        switch (request.action) {
            case 'send_message':
                return this.handleSendMessage(request.params);
            case 'get_message':
                return this.handleGetMessage(request.params);
            case 'get_status':
                return this.success({ online: true, good: true });
            default:
                return this.error(`Unsupported action: ${request.action}`, 1404, request.echo);
        }
    }

    private handleSendMessage(params: any): UnifiedResponse {
        const { chat_id, message, message_type = 'private' } = params;

        if (!chat_id || !message) {
            return this.error('Missing chat_id or message', 100);
        }

        const messageId = `http_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

        this.messageStore.set(messageId, {
            message_id: messageId,
            chat_id,
            message_type,
            message,
            timestamp: Date.now()
        });

        return this.success({ message_id: messageId });
    }

    private handleGetMessage(params: any): UnifiedResponse {
        const { message_id } = params;

        if (!message_id) {
            return this.error('Missing message_id', 100);
        }

        const message = this.messageStore.get(message_id);
        if (!message) {
            return this.error('Message not found', 1404);
        }

        return this.success(message);
    }

    getCapabilities(): PlatformCapabilities {
        return {
            supports: [
                'send_message',
                'get_message',
                'get_status'
            ],
            extensions: [
                'http.direct',
                'lightweight'
            ]
        };
    }
}