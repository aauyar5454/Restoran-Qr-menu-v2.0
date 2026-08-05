import { useEffect } from "react";

export default function useTitle(title) {
  useEffect(() => {
    document.title = title ? `Cepte Menü | ${title}` : "Cepte Menü - Dijital QR Menü Sistemi";
  }, [title]);
}
