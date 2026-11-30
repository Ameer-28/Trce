'use client';

import * as React from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Building2, X } from 'lucide-react';
import type { FiberClass } from '@trce/shared';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { createAdminBrand } from '../api';

export interface AddBrandModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function AddBrandModal({ isOpen, onClose }: AddBrandModalProps) {
  const queryClient = useQueryClient();
  const [name, setName] = React.useState('');
  const [foundedCity, setFoundedCity] = React.useState('Bandung');
  const [tagline, setTagline] = React.useState('');
  const [description, setDescription] = React.useState('');
  const [primaryFiberClass, setPrimaryFiberClass] = React.useState<FiberClass>('cellulose_pure');
  const [monoMaterialPct, setMonoMaterialPct] = React.useState('85');
  const [takeBackRate, setTakeBackRate] = React.useState('20');
  const [dppCount, setDppCount] = React.useState('100');
  const [sampleCodes, setSampleCodes] = React.useState('');

  const createMutation = useMutation({
    mutationFn: createAdminBrand,
    onSuccess: (created) => {
      toast.success(`Mitra merek "${created.name}" berhasil ditambahkan.`);
      queryClient.invalidateQueries({ queryKey: ['b2b-brands'] });
      setName('');
      setTagline('');
      setDescription('');
      setSampleCodes('');
      onClose();
    },
    onError: (err: Error) => {
      toast.error(err.message || 'Gagal menambahkan mitra merek.');
    },
  });

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim().length < 2) {
      toast.error('Nama merek minimal 2 karakter.');
      return;
    }
    if (tagline.trim().length < 3) {
      toast.error('Tagline minimal 3 karakter.');
      return;
    }
    if (description.trim().length < 10) {
      toast.error('Deskripsi minimal 10 karakter.');
      return;
    }

    const parsedCodes = sampleCodes
      .split(',')
      .map((c) => c.trim().toUpperCase())
      .filter((c) => c.length >= 3);

    createMutation.mutate({
      name: name.trim(),
      founded_city: foundedCity.trim(),
      tagline: tagline.trim(),
      description: description.trim(),
      primary_fiber_class: primaryFiberClass,
      mono_material_percentage: Math.min(100, Math.max(0, Number(monoMaterialPct) || 0)),
      take_back_rate: Math.min(100, Math.max(0, Number(takeBackRate) || 0)),
      dpp_registered_count: Math.max(0, Number(dppCount) || 0),
      sample_garment_codes: parsedCodes,
      verified_partner: true,
    });
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-brand-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#061716]/55 backdrop-blur-md"
    >
      <div className="trce-glass rounded-3xl max-w-lg w-full p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between pb-3 border-b border-[#0F766E]/20">
          <div className="flex items-center gap-2 font-bold text-[#061716] text-sm">
            <Building2 className="w-4 h-4 text-[#0F766E]" aria-hidden="true" />
            <h2 id="add-brand-modal-title">Tambah Mitra Merek Baru</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup dialog"
            className="text-[#3D5451] hover:text-[#061716] p-1 rounded-xl hover:bg-white/60 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label htmlFor="brand-name" className="font-bold text-[#061716]">
                Nama Merek *
              </label>
              <Input
                id="brand-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Contoh: Serat Nusantara"
                required
              />
            </div>
            <div className="space-y-1">
              <label htmlFor="brand-city" className="font-bold text-[#061716]">
                Kota Asal *
              </label>
              <Input
                id="brand-city"
                value={foundedCity}
                onChange={(e) => setFoundedCity(e.target.value)}
                placeholder="Bandung"
                required
              />
            </div>
          </div>

          <div className="space-y-1">
            <label htmlFor="brand-tagline" className="font-bold text-[#061716]">
              Tagline Singkat *
            </label>
            <Input
              id="brand-tagline"
              value={tagline}
              onChange={(e) => setTagline(e.target.value)}
              placeholder="Contoh: Busana Katun Organik Mono-Material"
              required
            />
          </div>

          <div className="space-y-1">
            <label htmlFor="brand-desc" className="font-bold text-[#061716]">
              Deskripsi Komitmen Sirkular *
            </label>
            <textarea
              id="brand-desc"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
              required
              placeholder="Jelaskan pendekatan material dan program daur ulang merek..."
              className="w-full rounded-xl border border-[#0F766E]/25 bg-white/80 px-3 py-2 text-xs text-[#061716] focus:outline-hidden focus-visible:ring-2 focus-visible:ring-[#0F766E]"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label htmlFor="brand-fiber" className="font-bold text-[#061716]">
                Kelas Serat Utama
              </label>
              <Select
                id="brand-fiber"
                value={primaryFiberClass}
                onChange={(e) => setPrimaryFiberClass(e.target.value as FiberClass)}
                className="text-xs"
              >
                <option value="cellulose_pure">Selulosa Murni</option>
                <option value="synthetic_pure">Sintetis Murni</option>
                <option value="other_pure">Serat Murni Lain</option>
                <option value="blend">Campuran</option>
              </Select>
            </div>
            <div className="space-y-1">
              <label htmlFor="brand-dpp" className="font-bold text-[#061716]">
                Jumlah Paspor DPP
              </label>
              <Input
                id="brand-dpp"
                type="number"
                min={0}
                value={dppCount}
                onChange={(e) => setDppCount(e.target.value)}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label htmlFor="brand-mono" className="font-bold text-[#061716]">
                Mono-Material (%)
              </label>
              <Input
                id="brand-mono"
                type="number"
                min={0}
                max={100}
                value={monoMaterialPct}
                onChange={(e) => setMonoMaterialPct(e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <label htmlFor="brand-takeback" className="font-bold text-[#061716]">
                Take-Back Rate (%)
              </label>
              <Input
                id="brand-takeback"
                type="number"
                min={0}
                max={100}
                step="0.1"
                value={takeBackRate}
                onChange={(e) => setTakeBackRate(e.target.value)}
              />
            </div>
          </div>

          <div className="space-y-1">
            <label htmlFor="brand-codes" className="font-bold text-[#061716]">
              Kode Contoh Paspor (opsional, pisahkan koma)
            </label>
            <Input
              id="brand-codes"
              value={sampleCodes}
              onChange={(e) => setSampleCodes(e.target.value)}
              placeholder="TR-2K9M4P7V, TR-3N8V5X9Q"
            />
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-[#0F766E]/20">
            <Button type="button" variant="outline" size="sm" onClick={onClose}>
              Batal
            </Button>
            <Button
              type="submit"
              size="sm"
              disabled={createMutation.isPending}
              className="bg-[#0F766E] hover:bg-[#0B5B55] text-white font-bold rounded-xl"
            >
              {createMutation.isPending ? 'Menyimpan...' : 'Simpan Mitra Merek'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
