import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  fetchExpensesByDevice,
  fetchAllExpenses,
  fetchExpenseCategories,
  addExpense,
  updateExpense,
  deleteExpense,
} from "@/lib/expenses";
import type { NewExpenseInput } from "@/types";

export function useExpensesByDevice(deviceId: string) {
  return useQuery({
    queryKey: ["expenses", deviceId],
    queryFn: () => fetchExpensesByDevice(deviceId),
    enabled: !!deviceId,
  });
}

export function useAllExpenses() {
  return useQuery({
    queryKey: ["expenses", "all"],
    queryFn: fetchAllExpenses,
  });
}

export function useExpenseCategories() {
  return useQuery({
    queryKey: ["expenseCategories"],
    queryFn: fetchExpenseCategories,
  });
}

export function useAddExpense() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: NewExpenseInput) => addExpense(input),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["expenses", variables.deviceId] });
      queryClient.invalidateQueries({ queryKey: ["expenses", "all"] });
      queryClient.invalidateQueries({ queryKey: ["expenseCategories"] });
      queryClient.invalidateQueries({ queryKey: ["metrics"] });
      queryClient.invalidateQueries({ queryKey: ["sales"] });
    },
  });
}

export function useUpdateExpense() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<NewExpenseInput> }) => updateExpense(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["expenses"] });
      queryClient.invalidateQueries({ queryKey: ["expenseCategories"] });
      queryClient.invalidateQueries({ queryKey: ["metrics"] });
      queryClient.invalidateQueries({ queryKey: ["sales"] });
    },
  });
}

export function useDeleteExpense() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteExpense(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["expenses"] });
      queryClient.invalidateQueries({ queryKey: ["expenseCategories"] });
      queryClient.invalidateQueries({ queryKey: ["metrics"] });
      queryClient.invalidateQueries({ queryKey: ["sales"] });
    },
  });
}