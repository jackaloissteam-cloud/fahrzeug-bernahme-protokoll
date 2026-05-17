import axios from "axios";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
export const API = `${BACKEND_URL}/api`;

export const api = axios.create({ baseURL: API });

export const listProtocols = () => api.get("/protocols").then((r) => r.data);
export const getProtocol = (id) => api.get(`/protocols/${id}`).then((r) => r.data);
export const createProtocol = (data) => api.post("/protocols", data).then((r) => r.data);
export const updateProtocol = (id, data) => api.put(`/protocols/${id}`, data).then((r) => r.data);
export const deleteProtocol = (id) => api.delete(`/protocols/${id}`).then((r) => r.data);

export const uploadPhoto = (id, file) => {
    const fd = new FormData();
    fd.append("file", file);
    return api.post(`/protocols/${id}/photos`, fd, {
        headers: { "Content-Type": "multipart/form-data" },
    }).then((r) => r.data);
};

export const deletePhoto = (id, fname) =>
    api.delete(`/protocols/${id}/photos/${fname}`).then((r) => r.data);

export const photoUrl = (id, fname) => `${API}/protocols/${id}/photos/${fname}`;
export const pdfUrl = (id) => `${API}/protocols/${id}/pdf`;
