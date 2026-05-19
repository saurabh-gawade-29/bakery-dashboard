/**
 * Print layout — stripped-down wrapper with no nav, sidebar, or dashboard chrome.
 * Pages under (print)/ are designed to be opened in a new tab and printed.
 */

export default function PrintLayout({ children }: { children: React.ReactNode }) {
  return <div className="min-h-screen bg-white">{children}</div>
}
