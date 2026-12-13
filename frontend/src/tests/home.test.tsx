import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it } from "vitest";
import App from "../App";
import { TOKEN_STORAGE_KEY } from "../api/client";

function makeFakeJwt(role: "user" | "admin" = "user"): string {
  const header = btoa(JSON.stringify({ alg: "HS256", typ: "JWT" }));
  const exp = Math.floor(Date.now() / 1000) + 3600;
  const payload = btoa(JSON.stringify({ sub: "user-1", role, exp }));
  return `${header}.${payload}.sig`;
}

describe("Home Page", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("renders the Vela-inspired hero, stats strip, navigation links, and platform info", () => {
    render(
      <MemoryRouter initialEntries={["/"]}>
        <App />
      </MemoryRouter>
    );

    expect(screen.getByText(/on your terms/i)).toBeInTheDocument();
    expect(screen.getByText(/nothing great is/i)).toBeInTheDocument();
    expect(screen.getByText(/atomic lock safety/i)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /browse events/i })).toHaveAttribute("href", "/events");
    expect(screen.getByRole("link", { name: /create account/i })).toHaveAttribute(
      "href",
      "/register"
    );
    expect(screen.getByText(/zero overselling/i)).toBeInTheDocument();
  });

  it("shows My Bookings CTA when authenticated", () => {
    localStorage.setItem(TOKEN_STORAGE_KEY, makeFakeJwt("user"));

    render(
      <MemoryRouter initialEntries={["/"]}>
        <App />
      </MemoryRouter>
    );

    expect(screen.getByRole("link", { name: /browse events/i })).toHaveAttribute("href", "/events");
    expect(screen.getByRole("link", { name: /view my bookings/i })).toHaveAttribute(
      "href",
      "/bookings"
    );
  });
});
