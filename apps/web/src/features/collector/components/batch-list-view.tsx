'use client';

import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { BATCH_STATUS_LABELS, ROUTE_LABELS, type BatchStatus } from '@trce/shared';
import { Boxes, Calendar, FileText, Loader2, MapPin, Package } from 'lucide-react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { Select } from '@/components/ui/select';
import { fetchBatches } from '../api';

export function BatchListView() {
  const [statusFilter, setStatusFilter] = useState<string>('all');

  const { data: batches = [], isLoading } = useQuery({
    queryKey: ['collector-batches', statusFilter],
    queryFn: () =>
      fetchBatches({
        status: statusFilter !== 'all' ? (statusFilter as BatchStatus) : undefined,
        limit: 50,
      }),
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h2 className="text-xl sm:text-2xl font-black uppercase tracking-tight text-[#061716] flex items-center gap-2">
            <Boxes className="w-5 h-5 text-[#061716]" />
            <span>Kelola Batch &amp; Manifest Daur Ulang</span>
          </h2>
          <p className="text-xs sm:text-sm text-[#3D5451] mt-0.5">
            Daftar pengelompokan pakaian terpilah per rute akhir masa pakai di titik kumpul Anda
          </p>
        </div>

        <div className="sm:w-56">
          <Select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter status batch"
            className="rounded-xl"
          >
            <option value="all">Semua Status</option>
            <option value="open">Batch Terbuka (Open)</option>
            <option value="sealed">Batch Disegel (Sealed)</option>
            <option value="handed_over">Sudah Diserahkan (Handed Over)</option>
          </Select>
        </div>
      </div>

      {isLoading ? (
        <div className="flex flex-col items-center justify-center py-24 text-[#3D5451] gap-2 trce-glass rounded-3xl">
          <Loader2 className="w-8 h-8 animate-spin text-[#061716]" />
          <p className="text-xs font-bold uppercase tracking-wider">Memuat data batch...</p>
        </div>
      ) : batches.length === 0 ? (
        <div className="text-center py-16 px-4 rounded-3xl border-2 border-dashed border-[#0F766E]/40 trce-glass">
          <Boxes className="w-12 h-12 text-[#0F766E] mx-auto mb-2" />
          <h4 className="font-black uppercase tracking-tight text-[#061716] text-base">
            Belum Ada Batch
          </h4>
          <p className="text-[#3D5451] text-sm mt-1 max-w-sm mx-auto">
            Batch akan terbuat secara otomatis saat Anda memproses serah-terima pakaian (drop-off)
            dari konsumen.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {batches.map((batch) => {
            const routeMeta = ROUTE_LABELS[batch.route];
            const statusLabel =
              (BATCH_STATUS_LABELS as Record<string, string>)[batch.status] || batch.status;

            return (
              <Card
                key={batch.id}
                className="p-5 rounded-3xl trce-glass hover:border-[#0F766E]/60 transition-all flex flex-col justify-between space-y-4"
              >
                <div className="space-y-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="space-y-1">
                      <span className="inline-block px-2.5 py-0.5 rounded-full bg-[#061716] text-white text-[11px] font-mono font-bold uppercase tracking-wider">
                        Batch #{batch.id.slice(0, 8)}
                      </span>
                      <h3 className="font-black text-[#061716] text-base tracking-tight pt-1">
                        {routeMeta?.title || batch.route}
                      </h3>
                    </div>
                    <Badge
                      variant={
                        batch.status === 'open'
                          ? 'default'
                          : batch.status === 'sealed'
                            ? 'warning'
                            : 'secondary'
                      }
                      className="rounded-full text-xs font-bold"
                    >
                      {statusLabel}
                    </Badge>
                  </div>

                  <div className="space-y-1.5 text-xs text-[#3D5451] trce-glass-subtle p-3.5 rounded-2xl">
                    <div className="flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-[#3D5451] shrink-0" />
                      <span>
                        {batch.drop_point.name} — {batch.drop_point.city}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <Package className="w-3.5 h-3.5 text-[#3D5451] shrink-0" />
                      <span className="font-bold text-[#061716]">
                        {batch.total_items ?? '0'} item pakaian dalam batch
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5 text-[#3D5451] pt-0.5">
                      <Calendar className="w-3.5 h-3.5 shrink-0" />
                      <span>
                        Dibuat pada{' '}
                        {new Date(batch.created_at).toLocaleDateString('id-ID', {
                          dateStyle: 'medium',
                        })}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="pt-1">
                  <Link href={`/collector/batches/${batch.id}`}>
                    <Button
                      variant="outline"
                      size="sm"
                      className="w-full gap-1.5 text-xs font-bold uppercase tracking-wider rounded-xl border-[#061716] text-[#061716] hover:bg-[#061716] hover:text-white transition-colors min-h-[40px]"
                    >
                      <FileText className="w-3.5 h-3.5" />
                      <span>Buka &amp; Cetak Manifest Batch</span>
                    </Button>
                  </Link>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
