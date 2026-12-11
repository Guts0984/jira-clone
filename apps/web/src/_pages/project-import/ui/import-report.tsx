import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { ImportProgress } from '@/entities/import/model/import';
import { Button } from '@/ui/button';

export function ImportReport({
  report,
  onPage,
}: {
  report: ImportProgress['report'];
  onPage: (page: number) => void;
}) {
  const pages = Math.max(1, Math.ceil(report.total / report.limit));
  return (
    <section aria-labelledby="import-report" className="space-y-3">
      <h2 id="import-report" className="text-sm font-medium">
        Rows that were skipped ({report.total})
      </h2>
      <div className="overflow-hidden rounded-lg border">
        <table className="w-full text-sm">
          <thead className="bg-muted/40 text-left text-xs text-muted-foreground">
            <tr>
              <th scope="col" className="w-24 px-4 py-2 font-medium">
                Row
              </th>
              <th scope="col" className="px-4 py-2 font-medium">
                Reason
              </th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {report.items.map((row) => (
              <tr key={row.rowNumber}>
                <td className="px-4 py-2 font-mono tabular-nums">{row.rowNumber}</td>
                <td className="px-4 py-2 text-muted-foreground">{row.reason}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {pages > 1 && (
        <div className="flex items-center justify-end gap-2 text-sm text-muted-foreground">
          <span className="tabular-nums">
            Page {report.page} of {pages}
          </span>
          <Button
            variant="outline"
            size="icon"
            aria-label="Previous page"
            disabled={report.page <= 1}
            onClick={() => onPage(report.page - 1)}
          >
            <ChevronLeft aria-hidden />
          </Button>
          <Button
            variant="outline"
            size="icon"
            aria-label="Next page"
            disabled={report.page >= pages}
            onClick={() => onPage(report.page + 1)}
          >
            <ChevronRight aria-hidden />
          </Button>
        </div>
      )}
    </section>
  );
}
