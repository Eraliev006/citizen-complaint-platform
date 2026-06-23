import api from './api';

export const otpService = {
  async send(email: string): Promise<void> {
    await api.post('/otp/send', { email });
  },
  async verify(email: string, code: string): Promise<void> {
    await api.post('/otp/verify', { email, code });
  },
};
