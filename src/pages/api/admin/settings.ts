import type { APIRoute } from 'astro';
import {
    getAdminUserFromToken,
    getPaypalEmail,
    updateStoreSetting,
    STORE_SETTING_PAYPAL_EMAIL,
} from '../../../lib/supabase';

const ADMIN_EMAIL = 'admin@digitalstoretrujillo.store';
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const GET: APIRoute = async ({ request }) => {
    const authHeader = request.headers.get('Authorization');
    const adminUser = await getAdminUserFromToken(authHeader);

    if (!adminUser || adminUser.email !== ADMIN_EMAIL) {
        return new Response(JSON.stringify({ error: 'No autorizado' }), { status: 401 });
    }

    const paypalEmail = await getPaypalEmail();

    return new Response(JSON.stringify({ paypal_email: paypalEmail }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
    });
};

export const PUT: APIRoute = async ({ request }) => {
    try {
        const authHeader = request.headers.get('Authorization');
        const adminUser = await getAdminUserFromToken(authHeader);

        if (!adminUser || adminUser.email !== ADMIN_EMAIL) {
            return new Response(JSON.stringify({ error: 'No autorizado' }), { status: 401 });
        }

        const body = await request.json();
        const paypalEmail = String(body?.paypal_email || '').trim();

        if (!paypalEmail || !EMAIL_REGEX.test(paypalEmail) || paypalEmail.length > 254) {
            return new Response(JSON.stringify({ error: 'Ingresa un correo de PayPal válido' }), {
                status: 400,
            });
        }

        const updated = await updateStoreSetting(STORE_SETTING_PAYPAL_EMAIL, paypalEmail);
        if (!updated) {
            return new Response(JSON.stringify({ error: 'No se pudo guardar la configuración' }), {
                status: 500,
            });
        }

        return new Response(JSON.stringify({ success: true, paypal_email: paypalEmail }), {
            status: 200,
        });
    } catch (error: any) {
        console.error('Error updating settings:', error);
        return new Response(JSON.stringify({ error: error.message || 'Error interno' }), {
            status: 500,
        });
    }
};
