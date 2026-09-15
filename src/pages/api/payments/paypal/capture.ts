import type { APIRoute } from 'astro';
import { supabaseAdmin } from '../../../../lib/supabase';
import { PaypalService } from '../../../../lib/paypal';

export const GET: APIRoute = async ({ url }) => {
    try {
        const orderId = url.searchParams.get('orderId');
        const paypalOrderId = url.searchParams.get('token'); // PayPal provides 'token' which is the Order ID

        if (!orderId || !paypalOrderId) {
            const errorUrl = '/payment?status=error';
            return new Response(`
                <html>
                    <head>
                        <meta charset="utf-8">
                        <meta http-equiv="refresh" content="0;url=${errorUrl}">
                    </head>
                    <body>
                        <script>window.location.replace('${errorUrl}');</script>
                    </body>
                </html>
            `, {
                status: 200,
                headers: { 'Content-Type': 'text/html' }
            });
        }

        if (!supabaseAdmin) {
            throw new Error('Supabase Admin client not initialized');
        }

        // 1. Capture the PayPal payment
        const capture = await PaypalService.captureOrder(paypalOrderId);

        if (capture.status === 'COMPLETED') {
            // 2. Update order in database
            const { error: updateError } = await supabaseAdmin
                .from('orders')
                .update({
                    payment_status: 'verified',
                    status: 'processing',
                    updated_at: new Date().toISOString()
                })
                .eq('id', orderId);

            if (updateError) {
                console.error('Database update error:', updateError);
                throw new Error('Payment captured but failed to update order in database');
            }

            const successUrl = `/payment?status=success&orderId=${encodeURIComponent(orderId)}&verified=true`;
            return new Response(`
                <html>
                    <head>
                        <meta charset="utf-8">
                        <meta http-equiv="refresh" content="0;url=${successUrl}">
                        <title>Pago verificado</title>
                    </head>
                    <body>
                        <script>
                            window.location.replace('${successUrl}');
                        </script>
                        <div style="font-family: sans-serif; text-align: center; padding-top: 50px;">
                            <h2>Pago Verificado</h2>
                            <p>Redirigiendo a tu pedido...</p>
                        </div>
                    </body>
                </html>
            `, {
                status: 200,
                headers: {
                    'Content-Type': 'text/html'
                }
            });
        } else {
            throw new Error(`PayPal payment status: ${capture.status}`);
        }

    } catch (error: any) {
        console.error('PayPal Capture Error:', error);
        const orderId = url.searchParams.get('orderId') || '';
        const errorUrl = `/payment?status=error&orderId=${encodeURIComponent(orderId)}`;
        return new Response(`
            <html>
                <head>
                    <meta charset="utf-8">
                    <meta http-equiv="refresh" content="0;url=${errorUrl}">
                    <title>Error de pago</title>
                </head>
                <body>
                    <script>
                        window.location.replace('${errorUrl}');
                    </script>
                    <p>No se pudo verificar el pago. Redirigiendo...</p>
                </body>
            </html>
        `, {
            status: 200,
            headers: {
                'Content-Type': 'text/html'
            }
        });
    }
};
