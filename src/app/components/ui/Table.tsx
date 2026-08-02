import { motion } from"motion/react";
import { ReactNode } from"react";

interface TableProps {
  headers: string[];
  children: ReactNode;
  className?: string;
}

export function Table({
  headers,
  children,
  className ="",
}: TableProps) {
  return (
    <div className={`overflow-x-auto ${className}`}>
      <div className="inline-block min-w-full align-middle">
        <div className="overflow-hidden border-2 border-border rounded-2xl shadow-lg">
          <table className="min-w-full divide-y-2 divide-border">
            <thead className="bg-muted/50">
              <tr>
                {headers.map((header, index) => (
                  <th
                    key={index}
                    /* 🔥 FIX: Jika header adalah 'Actions', otomatis set text-right biar sejajar sama tombol */
                    className={`px-6 py-4 text-sm font-semibold text-foreground tracking-wider ${
                      header.toLowerCase() ==="actions"
                        ?"text-right"
                        :"text-left"
                    }`}
                  >
                    {header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="bg-card divide-y divide-border">
              {children}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

interface TableRowProps {
  children: ReactNode;
  onClick?: () => void;
  className?: string;
}

export function TableRow({
  children,
  onClick,
  className ="",
}: TableRowProps) {
  return (
    <motion.tr
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      onClick={onClick}
      className={`${
        onClick ?"cursor-pointer hover:bg-muted/30" :""
      } transition-colors ${className}`}
    >
      {children}
    </motion.tr>
  );
}

interface TableCellProps {
  children: ReactNode;
  className?: string;
}

export function TableCell({
  children,
  className ="",
}: TableCellProps) {
  return (
    /* 🔥 FIX: Hapus whitespace-nowrap agar elemen di dalamnya bisa diatur alignment-nya dengan fleksibel */
    <td className={`px-6 py-4 text-sm ${className}`}>
      {children}
    </td>
  );
}