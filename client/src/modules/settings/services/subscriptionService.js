import { axiosClient } from '../../../services/api/axiosClient.js';

export async function getCurrentSubscriptionRequest() {
  const response = await axiosClient.get('/subscriptions/current');
  return response.data.data.subscription;
}

export async function updateCurrentSubscriptionRequest(payload) {
  const response = await axiosClient.patch('/subscriptions/current', payload);
  return response.data.data.subscription;
}
