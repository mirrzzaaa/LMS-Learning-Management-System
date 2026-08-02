import React, { useEffect, useState } from "react";
import { Button } from "../Button";
import { ArrowRight, Loader2 } from "lucide-react";

interface MidtransPaymentProps {
  // Make both optional so they can be used interchangeably
  courseId?: number;
  planId?: number;
  courseTitle: string;
  amount: number;
  onSuccess: (orderId: string) => void;
  onPending?: (orderId: string) => void;
  onError?: (error: string) => void;
  disabled?: boolean;
}

declare global {
  interface Window {
    snap: {
      pay: (
        token: string,
        options: {
          onSuccess: (result: any) => void;
          onPending: (result: any) => void;
          onError: (result: any) => void;
          onClose: () => void;
        },
      ) => void;
    };
  }
}

export function MidtransPayment({
  courseId,
  planId,
  courseTitle,
  amount,
  onSuccess,
  onPending,
  onError,
  disabled = false,
}: MidtransPaymentProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [snapLoaded, setSnapLoaded] = useState(false);

  useEffect(() => {
    const script = document.createElement("script");
    script.src =
      "https://app.sandbox.midtrans.com/snap/snap.js";
    script.setAttribute(
      "data-client-key",
      "Mid-client-lTnhaGpNAUt2ezPi",
    );
    script.async = true;
    script.onload = () => setSnapLoaded(true);
    document.body.appendChild(script);

    const style = document.createElement("style");
    style.innerHTML = `
      #snap-midtrans, .midtrans-pay-modal, #snap-container {
        z-index: 9999999 !important;
        pointer-events: all !important;
      }
      iframe#snap-midtrans {
        display: block !important;
        pointer-events: all !important;
      }
    `;
    document.head.appendChild(style);

    return () => {
      if (document.body.contains(script))
        document.body.removeChild(script);
      if (document.head.contains(style))
        document.head.removeChild(style);
    };
  }, []);

  const handlePayment = async () => {
    try {
      setIsLoading(true);
      const { supabase } = await import(
        "/src/utils/supabase-client"
      );
      const { projectId, publicAnonKey } = await import(
        "/utils/supabase/info"
      );

      const {
        data: { user },
      } = await supabase.auth.getUser();
      const sessionId = localStorage.getItem("session_id");

      if (!user || !sessionId)
        throw new Error("Session expired, please login again.");

      // 1. Get Token with Dynamic Payload
      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/midtrans-pay`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            apikey: publicAnonKey,
            Authorization: `Bearer ${publicAnonKey}`,
          },
          body: JSON.stringify({
            sessionId: sessionId,
            course: {
              // If courseId exists use it, otherwise (membership) send null
              course_id: courseId || null,
              // If planId exists (membership) use it, otherwise send null
              plan_id: planId || null,
              price: amount,
              title: courseTitle,
            },
            user: { id: user.id, email: user.email },
          }),
        },
      );

      if (!response.ok)
        throw new Error("Failed to create payment token");
      const data = await response.json();

      // 2. Save Transaction to DB (Supports plan_id)
      await supabase.from("transactions").insert([
        {
          user_id: user.id,
          course_id: courseId || null,
          plan_id: planId || null, // Insert into plan_id column if it's membership
          amount: amount,
          status: "pending",
          order_id: data.orderId,
          snap_token: data.token,
        },
      ]);

      if (!window.snap) throw new Error("Midtrans not ready yet.");

      window.snap.pay(data.token, {
        onSuccess: (result) =>
          onSuccess(data.orderId || result.order_id),
        onPending: (result) =>
          onPending?.(data.orderId || result.order_id),
        onError: () => {
          if (onError) onError("Payment failed.");
          setIsLoading(false);
        },
        onClose: () => setIsLoading(false),
      });
    } catch (error: any) {
      console.error("❌ Error:", error.message);
      if (onError) onError(error.message);
      setIsLoading(false);
    }
  };

  return (
    <Button
      variant="primary"
      className="w-full py-6 text-lg font-semibold group transition-all"
      onClick={handlePayment}
      disabled={disabled || isLoading || !snapLoaded}
    >
      {isLoading ? (
        <Loader2 className="animate-spin mr-2" />
      ) : (
        <span className="flex items-center gap-2">
          Pay Now{" "}
          <ArrowRight className="group-hover:translate-x-1 transition-transform" />
        </span>
      )}
    </Button>
  );
}