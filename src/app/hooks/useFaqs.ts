import { useState, useCallback } from "react";
import { supabase } from "/src/utils/supabase-client";

export function useFaqs() {
  const [loading, setLoading] = useState(false);

  const getFaqs = useCallback(async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from("faqs")
      .select("*")
      .order("order_index", { ascending: true });
    setLoading(false);
    if (error) throw error;
    return data || [];
  }, []);

  const addFaq = async (payload: {
    question: string;
    answer: string;
    order_index: number;
  }) => {
    setLoading(true);
    const { error } = await supabase
      .from("faqs")
      .insert([payload]);
    setLoading(false);
    if (error) throw error;
  };

  const updateFaq = async (id: number, payload: any) => {
    setLoading(true);
    const { faq_id, created_at, ...cleanPayload } = payload;
    const { error } = await supabase
      .from("faqs")
      .update(cleanPayload)
      .eq("faq_id", id);
    setLoading(false);
    if (error) throw error;
  };

  const deleteFaq = async (id: number) => {
    setLoading(true);
    const { error } = await supabase
      .from("faqs")
      .delete()
      .eq("faq_id", id);
    setLoading(false);
    if (error) throw error;
  };

  return { loading, getFaqs, addFaq, updateFaq, deleteFaq };
}