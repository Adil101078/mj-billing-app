import { useQuery, useMutation, useQueryClient, keepPreviousData } from '@tanstack/react-query';
import { invoiceAPI } from '../api';

export function useInvoices(params?: {
  status?: string;
  search?: string;
  page?: number;
  limit?: number;
  sortBy?: string;
  order?: 'asc' | 'desc';
}) {
  return useQuery({
    queryKey: ['invoices', params],
    queryFn: () => invoiceAPI.getAll(params),
  });
}

export function useInvoice(id: string) {
  return useQuery({
    queryKey: ['invoice', id],
    queryFn: () => invoiceAPI.getById(id),
    enabled: !!id,
  });
}

export function useInvoiceByNumber(invoiceNumber: string) {
  return useQuery({
    queryKey: ['invoice', 'number', invoiceNumber],
    queryFn: () => invoiceAPI.getByNumber(invoiceNumber),
    enabled: !!invoiceNumber,
  });
}

export function useDashboardStats(params?: Record<string, string>) {
  return useQuery({
    queryKey: params ? ['dashboard', 'stats', params] : ['dashboard', 'stats'],
    queryFn: () => invoiceAPI.getDashboardStats(params),
    placeholderData: keepPreviousData,
  });
}

export function useCreateInvoice() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: invoiceAPI.create,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['invoices'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
}

export function useUpdateInvoice() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: any }) =>
      invoiceAPI.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['invoices'] });
      queryClient.invalidateQueries({ queryKey: ['invoice'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
}

export function useUpdateInvoiceStatus() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) =>
      invoiceAPI.updateStatus(id, status),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['invoices'] });
      queryClient.invalidateQueries({ queryKey: ['invoice'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
}

export function useUpdateCashReceived() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, cashReceived }: { id: string; cashReceived: number }) =>
      invoiceAPI.updateCashReceived(id, cashReceived),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['invoices'] });
      queryClient.invalidateQueries({ queryKey: ['invoice'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
}

// Sets the total received (a correction), unlike useUpdateCashReceived which adds a payment
export function useSetCashReceivedTotal() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, cashReceived }: { id: string; cashReceived: number }) =>
      invoiceAPI.setCashReceivedTotal(id, cashReceived),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['invoices'] });
      queryClient.invalidateQueries({ queryKey: ['invoice'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
}

export function useDeleteInvoice() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: invoiceAPI.delete,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['invoices'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
}
