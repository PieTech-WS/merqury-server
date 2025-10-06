import { Interceptor, InterceptorContext, InterceptorResult } from '../types/interceptor';
import { UnifiedResponse } from '../types';

export class VoiceInterceptor implements Interceptor {
    name = 'voice-interceptor';
    priority = 10;

    async match(context: InterceptorContext): Promise<boolean> {
        const { action, adapter } = context;
        const voiceActions = ['send_voice', 'send_record', 'send_private_voice', 'send_group_voice'];

        return voiceActions.includes(action) && adapter.includes('onebot');
    }

    async before(context: InterceptorContext): Promise<InterceptorResult | void> {
        const { request } = context;

        console.log(`Intercepting voice action: ${context.action}`, request.params);

        if (this.hasVoiceFile(request.params)) {
            return { handled: false, continue: true };
        }

        return {
            handled: true,
            response: {
                status: 'failed',
                retcode: 2001,
                data: {
                    requires_upload: true,
                    upload_type: 'voice',
                    max_size: 10 * 1024 * 1024,
                    supported_formats: ['mp3', 'wav', 'amr', 'silk'],
                    upload_url: `/upload/voice?action=${context.action}&adapter=${context.adapter}`,
                    message: 'Voice file required, please upload first'
                },
                echo: request.echo,
                timestamp: Date.now()
            }
        };
    }

    async after(context: InterceptorContext, response: UnifiedResponse): Promise<UnifiedResponse | void> {
        if (response.status === 'ok') {
            console.log(`Voice message sent successfully: ${response.data?.message_id}`);

            return {
                ...response,
                data: {
                    ...response.data,
                    voice_sent: true,
                    intercepted: true
                }
            };
        }

        return response;
    }

    private hasVoiceFile(params: any): boolean {
        return params?.file && typeof params.file === 'string' &&
            (params.file.startsWith('http') || params.file.startsWith('file') || params.file.startsWith('base64'));
    }
}