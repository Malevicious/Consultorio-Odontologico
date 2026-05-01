"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

const menuItems = [
  { href: "/", label: "Inicio", icon: "🏠" },
  { href: "/pacientes", label: "Pacientes", icon: "👤" },
  { href: "/turnos", label: "Agenda / Turnos", icon: "📅" },
  { href: "/profesionales", label: "Profesionales", icon: "👨‍⚕️" },
  { href: "/historia-clinica", label: "Historia Clínica", icon: "📋" },
  { href: "/tratamientos", label: "Tratamientos", icon: "🦷" },
  { href: "/aranceles", label: "Aranceles", icon: "💲" },
  { href: "/presupuestos", label: "Presupuestos", icon: "💰" },
  { href: "/pagos", label: "Pagos", icon: "💳" },
];

export default function Sidebar() {
  const pathname = usePathname();
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      {/* Botón hamburguesa para móvil/tablet pequeña */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="fixed top-4 left-4 z-50 p-2 bg-sidebar text-sidebar-text rounded-lg md:hidden"
        aria-label="Abrir menú"
      >
        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          {isOpen ? (
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          ) : (
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
          )}
        </svg>
      </button>

      {/* Overlay para cerrar el menú en móvil */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-30 md:hidden"
          onClick={() => setIsOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed top-0 left-0 h-full w-64 bg-sidebar text-sidebar-text z-40 transform transition-transform duration-200 ease-in-out
          ${isOpen ? "translate-x-0" : "-translate-x-full"} md:translate-x-0`}
      >
        {/* Logo / Título */}
        <div className="p-5 border-b border-sidebar-hover">
          <h1 className="text-xl font-bold">🦷 Consultorio</h1>
          <p className="text-sm text-sidebar-text/70 mt-1">Gestión Odontológica</p>
        </div>

        {/* Search shortcut */}
        <div className="px-3 mt-3">
          <button
            onClick={() => {
              setIsOpen(false);
              window.dispatchEvent(new KeyboardEvent("keydown", { key: "k", ctrlKey: true }));
            }}
            className="w-full flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm text-sidebar-text/70 hover:bg-sidebar-hover hover:text-white transition-colors border border-sidebar-hover"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            <span>Buscar...</span>
            <kbd className="ml-auto text-[10px] bg-sidebar-hover/50 px-1.5 py-0.5 rounded font-mono">Ctrl+K</kbd>
          </button>
        </div>

        {/* Navegación */}
        <nav className="mt-4 px-3">
          {menuItems.map((item) => {
            const isActive =
              item.href === "/"
                ? pathname === "/"
                : pathname.startsWith(item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setIsOpen(false)}
                className={`flex items-center gap-3 px-4 py-3 mb-1 rounded-lg text-sm font-medium transition-colors
                  ${
                    isActive
                      ? "bg-primary text-white"
                      : "text-sidebar-text/80 hover:bg-sidebar-hover hover:text-white"
                  }`}
              >
                <span className="text-lg">{item.icon}</span>
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </aside>
    </>
  );
}
