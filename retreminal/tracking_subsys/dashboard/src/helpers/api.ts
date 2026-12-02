import axios from "axios";

const API_URL = "http://100.100.7.28:8000";

// using axios to simplify fetching results from API calls
export const readSensor = async (id: string) => {
    console.log(`${API_URL}/read/${id}`);
    const result = await axios.get(`${API_URL}/read/${id}`);
    return result.data;
};

export const controlDevice = async (id: string, state: string) => {
    const res = await axios.put(`${API_URL}/control/${id}`, {
        state,
    });
    return res.data;
};