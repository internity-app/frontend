import axios from 'axios';

/** 429 (batas permintaan) dan gangguan jaringan tanpa respons bersifat sementara, jadi permintaan yang sama boleh dicoba lagi. */
export const isTransientRequestError = (error: unknown): boolean =>
  axios.isAxiosError(error) && (!error.response || error.response.status === 429);
