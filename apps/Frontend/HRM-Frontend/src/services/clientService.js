
import Api from "../Api";

const clientService = {
    // List clients with optional params (page, limit, search)
    getClients: async (params) => {
        try {
            const response = await Api.get("/api/v1/clients", { params });
            return response.data;
        } catch (error) {
            throw error;
        }
    },

    // Create a new client
    createClient: async (data) => {
        try {
            const response = await Api.post("/api/v1/clients", data);
            return response.data;
        } catch (error) {
            throw error;
        }
    },

    // Update a client
    updateClient: async (id, data) => {
        try {
            const response = await Api.put(`/api/v1/clients/${id}`, data);
            return response.data;
        } catch (error) {
            throw error;
        }
    },

    // Get single client
    getClient: async (id) => {
        try {
            const response = await Api.get(`/api/v1/clients/${id}`);
            return response.data;
        } catch (error) {
            throw error;
        }
    }
};

export default clientService;
