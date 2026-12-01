import { notFound } from "next/navigation";

/** Internal rewrite target — looks like a normal 404 to outsiders. */
export default function HiddenAdminNotFound() {
  notFound();
}
