const formatNumber = (value: number) => {
  const isNegative = value < 0;
  const absValue = Math.abs(value);
  const fixed = absValue.toFixed(2);
  const [int, dec] = fixed.split(".");
  const formattedInt = int.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return `${isNegative ? "-" : ""}${formattedInt}.${dec}`;
};

export const formatPrice = (value: number | string) =>
  `₱${formatNumber(Number(value))}`;

export const formatImei = (imei: string) => {
  if (!imei || imei.startsWith("NO-IMEI")) return "No IMEI";
  return imei.replace(/(\d{5})(?=\d)/g, "$1 ").trim();
};

export const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });

export const todayIso = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
    d.getDate(),
  ).padStart(2, "0")}`;
};

export const isValidImei = (digits: string) => {
  if (!/^\d{15}$/.test(digits)) return false;
  let sum = 0;
  for (let i = 0; i < 15; i++) {
    let d = Number(digits[i]);
    // Luhn algorithm: double every second digit from the right (excluding check digit)
    // For 15-digit IMEI, this means odd indices from the left (0-indexed): 1,3,5,7,9,11,13
    if (i % 2 === 1) {
      d *= 2;
      if (d > 9) d -= 9;
    }
    sum += d;
  }
  return sum % 10 === 0;
};

export const formatDateTime = (iso: string) =>
  new Date(iso).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });