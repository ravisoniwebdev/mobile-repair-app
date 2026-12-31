"use client";

import { useState, type FormEvent } from "react";
import { waLink } from "@/lib/brand";

const field = "mt-1 h-13 w-full rounded-xl border border-neutral-500 bg-page px-4";
const devices = ["Phone", "MacBook", "iPad", "Apple Watch", "AirPods", "Android tablet"];

export default function BookingForm() {
  const [errors, setErrors] = useState<Record<string, string>>({});

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const data = new FormData(form);
    const get = (key: string) => String(data.get(key) ?? "").trim();
    const mobile = get("mobile").replace(/\D/g, "").replace(/^(91|0)(?=\d{10}$)/, "");

    const found: Record<string, string> = {};
    if (!get("name")) found.name = "Enter your name";
    if (!/^[6-9]\d{9}$/.test(mobile)) found.mobile = "Enter a 10-digit mobile number";
    if (!get("city")) found.city = "Enter your city";
    if (!get("problem")) found.problem = "Describe the problem";
    setErrors(found);

    const first = Object.keys(found)[0];
    if (first) {
      form.querySelector<HTMLInputElement>(`[name="${first}"]`)?.focus();
      return;
    }

    const message = [
      "Hi Buzzmeeh, I want to book a repair.",
      `Name: ${get("name")}`,
      `Mobile: ${mobile}`,
      `Device: ${get("device")}`,
      `City: ${get("city")}`,
      `Problem: ${get("problem")}`,
    ].join("\n");
    window.open(waLink(message), "_blank", "noopener,noreferrer");
  };

  const input = (name: string, label: string, type = "text", autoComplete?: string) => (
    <div>
      <label htmlFor={name}>{label}</label>
      <input
        id={name}
        name={name}
        type={type}
        autoComplete={autoComplete}
        aria-invalid={Boolean(errors[name])}
        aria-describedby={`${name}-error`}
        onChange={() => setErrors((old) => ({ ...old, [name]: "" }))}
        className={field}
      />
      <p id={`${name}-error`} aria-live="polite" className="min-h-6 text-sm text-red-700 dark:text-red-400">
        {errors[name]}
      </p>
    </div>
  );

  return (
    <form onSubmit={submit} noValidate className="grid gap-1">
      {input("name", "Name", "text", "name")}
      {input("mobile", "Mobile number", "tel", "tel")}
      <div className="pb-6">
        <label htmlFor="device">Device</label>
        <select id="device" name="device" className={field}>
          {devices.map((d) => <option key={d}>{d}</option>)}
        </select>
      </div>
      {input("city", "City")}
      {input("problem", "Problem")}
      <button type="submit" className="mt-2 cursor-pointer justify-self-start rounded-full bg-brand px-7 py-3.5 font-semibold text-black">
        Continue on WhatsApp
      </button>
    </form>
  );
}
