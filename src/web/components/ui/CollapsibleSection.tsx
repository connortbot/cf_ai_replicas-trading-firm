import { useState, ReactNode } from "react";

interface CollapsibleSectionProps {
  title: string;
  children: ReactNode;
  defaultOpen?: boolean;
}

export function CollapsibleSection({ title, children, defaultOpen = false }: CollapsibleSectionProps) {
  const [isOpen, setIsOpen] = useState(defaultOpen);

  return (
    <div className="border border-orange-500">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="w-full p-4 text-left bg-white hover:bg-orange-50 border-b border-orange-500 flex justify-between items-center"
      >
        <span className="font-bold text-black">{title}</span>
        <span className="text-orange-500 font-mono">
          {isOpen ? "−" : "+"}
        </span>
      </button>
      {isOpen && (
        <div className="p-4 bg-white">
          {children}
        </div>
      )}
    </div>
  );
}