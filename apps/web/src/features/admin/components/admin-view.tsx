'use client';

import * as React from 'react';
import Link from 'next/link';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import {
  DROP_POINT_TYPE_LABELS,
  ROUTE_LABELS,
  type DropPointType,
  type RouteType,
  type UserRole,
} from '@trce/shared';
import { ArrowLeft, Building2, Loader2, MapPin, Plus, ShieldCheck, Users, X } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import {
  createAdminDropPoint,
  fetchAdminDropPoints,
  fetchAdminUsers,
  updateAdminDropPoint,
  updateAdminUserRole,
} from '../api';

export interface AdminViewProps {
  initialTab?: 'drop-points' | 'users';
}

export function AdminView({ initialTab = 'drop-points' }: AdminViewProps = {}) {
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = React.useState<'drop-points' | 'users'>(initialTab);
  const [isAddModalOpen, setIsAddModalOpen] = React.useState(false);

  // Form states for new drop point
  const [name, setName] = React.useState('');
  const [type, setType] = React.useState<DropPointType>('bank_sampah');
  const [address, setAddress] = React.useState('');
  const [city, setCity] = React.useState('Jakarta Selatan');
  const [latitude, setLatitude] = React.useState('-6.2615');
  const [longitude, setLongitude] = React.useState('106.8106');
  const [selectedRoutes, setSelectedRoutes] = React.useState<RouteType[]>([
    'recycle_cellulose',
    'downcycle_blend',
    'manual_sort',
  ]);
  const [contact, setContact] = React.useState('');
  const [openingHours, setOpeningHours] = React.useState('Senin - Sabtu: 08:00 - 16:00');

  const {
    data: dropPoints,
    isLoading: isLoadingPoints,
    isError: isPointsError,
  } = useQuery({
    queryKey: ['admin-drop-points'],
    queryFn: fetchAdminDropPoints,
  });

  const {
    data: users,
    isLoading: isLoadingUsers,
    isError: isUsersError,
  } = useQuery({
    queryKey: ['admin-users'],
    queryFn: fetchAdminUsers,
  });

  const createPointMutation = useMutation({
    mutationFn: createAdminDropPoint,
    onSuccess: (created) => {
      toast.success(`Titik kumpul "${created.name}" berhasil dibuat.`);
      setIsAddModalOpen(false);
      setName('');
      setAddress('');
      queryClient.invalidateQueries({ queryKey: ['admin-drop-points'] });
    },
    onError: (err: Error) => {
      toast.error(err.message || 'Gagal membuat titik kumpul.');
    },
  });

  const toggleActiveMutation = useMutation({
    mutationFn: ({ id, is_active }: { id: string; is_active: boolean }) =>
      updateAdminDropPoint(id, { is_active }),
    onSuccess: (updated) => {
      toast.success(
        `Titik kumpul "${updated.name}" kini ${updated.is_active ? 'aktif' : 'dinonaktifkan'}.`,
      );
      queryClient.invalidateQueries({ queryKey: ['admin-drop-points'] });
    },
    onError: (err: Error) => {
      toast.error(err.message || 'Gagal memperbarui status titik kumpul.');
    },
  });

  const updateRoleMutation = useMutation({
    mutationFn: ({ userId, role }: { userId: string; role: UserRole }) =>
      updateAdminUserRole(userId, role),
    onSuccess: (updated) => {
      toast.success(`Peran ${updated.display_name} diubah menjadi "${updated.role}".`);
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
    },
    onError: (err: Error) => {
      toast.error(err.message || 'Gagal mengubah peran pengguna.');
    },
  });

  const handleCreateDropPoint = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      toast.error('Nama titik kumpul harus diisi.');
      return;
    }
    if (selectedRoutes.length === 0) {
      toast.error('Pilih minimal satu rute yang diterima.');
      return;
    }

    createPointMutation.mutate({
      name: name.trim(),
      type,
      address: address.trim() || null,
      city: city.trim(),
      latitude: parseFloat(latitude) || -6.2,
      longitude: parseFloat(longitude) || 106.8,
      accepted_routes: selectedRoutes,
      opening_hours: openingHours.trim() || null,
      contact: contact.trim() || null,
      is_active: true,
      is_verified: true,
    });
  };

  const toggleRoute = (route: RouteType) => {
    setSelectedRoutes((prev) =>
      prev.includes(route) ? prev.filter((r) => r !== route) : [...prev, route],
    );
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-[#0F766E]/20 pb-5">
        <div>
          <div className="flex items-center gap-2">
            <Badge
              variant="outline"
              className="bg-[#061716] text-white border-[#061716] text-xs font-bold gap-1 rounded-full"
            >
              <ShieldCheck className="w-3.5 h-3.5 text-[#FF7A4D]" /> Portal Administrator
            </Badge>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-[#061716] uppercase tracking-tight mt-2">
            Manajemen Titik Kumpul & Peran Pengguna
          </h1>
          <p className="text-xs sm:text-sm text-[#3D5451] mt-0.5">
            Kelola operasional titik kumpul tekstil dan delegasikan hak akses collector atau admin.
          </p>
        </div>

        <Link href="/wardrobe">
          <Button variant="outline" size="sm" className="gap-1.5 text-xs rounded-xl">
            <ArrowLeft className="w-3.5 h-3.5" /> Kembali ke Lemari
          </Button>
        </Link>
      </div>

      {/* Tabs */}
      <div className="inline-flex rounded-2xl trce-glass p-1.5 gap-1">
        <button
          type="button"
          onClick={() => setActiveTab('drop-points')}
          className={`px-4 py-2 text-xs sm:text-sm font-bold flex items-center gap-2 rounded-xl transition-all cursor-pointer ${
            activeTab === 'drop-points'
              ? 'bg-[#061716] text-white shadow-sm'
              : 'text-[#3D5451] hover:text-[#061716]'
          }`}
        >
          <Building2 className="w-4 h-4" />
          <span>Titik Kumpul ({dropPoints?.length || 0})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('users')}
          className={`px-4 py-2 text-xs sm:text-sm font-bold flex items-center gap-2 rounded-xl transition-all cursor-pointer ${
            activeTab === 'users'
              ? 'bg-[#061716] text-white shadow-sm'
              : 'text-[#3D5451] hover:text-[#061716]'
          }`}
        >
          <Users className="w-4 h-4" />
          <span>Pengguna & Peran ({users?.length || 0})</span>
        </button>
      </div>

      {/* TAB 1: DROP POINTS */}
      {activeTab === 'drop-points' && (
        <div className="space-y-4">
          <div className="flex flex-wrap justify-between items-center gap-3">
            <p className="text-xs text-[#3D5451]">
              Daftar seluruh titik kumpul penerima pakaian sirkular Trce.
            </p>
            <Button
              type="button"
              size="sm"
              onClick={() => setIsAddModalOpen(true)}
              className="gap-1.5 text-xs bg-[#0F766E] hover:bg-[#0B5B55] text-white font-bold rounded-xl"
            >
              <Plus className="w-4 h-4" />
              <span>Tambah Titik Kumpul</span>
            </Button>
          </div>

          {isLoadingPoints ? (
            <div className="p-12 flex justify-center text-[#3D5451] trce-glass rounded-3xl">
              <Loader2 className="w-6 h-6 animate-spin text-[#061716]" />
            </div>
          ) : isPointsError ? (
            <div className="p-6 bg-red-50 text-red-700 text-xs rounded-2xl border border-red-200">
              Gagal memuat data titik kumpul.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {dropPoints?.map((dp) => (
                <Card key={dp.id} className="p-5 trce-glass rounded-3xl space-y-3">
                  <div className="flex justify-between items-start gap-2">
                    <div>
                      <h3 className="font-bold text-[#061716] text-sm">{dp.name}</h3>
                      <p className="text-xs text-[#3D5451] flex items-center gap-1 mt-0.5">
                        <MapPin className="w-3.5 h-3.5 text-[#3D5451]" />
                        <span>
                          {dp.city} — {DROP_POINT_TYPE_LABELS[dp.type] || dp.type}
                        </span>
                      </p>
                    </div>

                    <Badge
                      variant={dp.is_active ? 'default' : 'outline'}
                      className={`text-xs font-bold rounded-full ${
                        dp.is_active
                          ? 'bg-[#061716] text-white'
                          : 'text-[#3D5451] border-[#0F766E]/40'
                      }`}
                    >
                      {dp.is_active ? 'Aktif' : 'Nonaktif'}
                    </Badge>
                  </div>

                  {dp.address && (
                    <p className="text-xs text-[#3D5451] line-clamp-2">{dp.address}</p>
                  )}

                  <div className="pt-2 border-t border-[#0F766E]/20 flex items-center justify-between">
                    <span className="text-xs text-[#3D5451]">
                      Rute: {dp.accepted_routes.length} diterima
                    </span>

                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() =>
                        toggleActiveMutation.mutate({
                          id: dp.id,
                          is_active: !dp.is_active,
                        })
                      }
                      className="text-xs text-[#3D5451] hover:text-[#061716] h-7 px-2.5 rounded-xl"
                    >
                      {dp.is_active ? 'Nonaktifkan' : 'Aktifkan'}
                    </Button>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: USERS & ROLES */}
      {activeTab === 'users' && (
        <div className="space-y-4">
          <p className="text-xs text-[#3D5451]">
            Daftar pengguna terdaftar. Anda dapat mengubah peran pengguna menjadi Consumer,
            Collector, atau Admin.
          </p>

          {isLoadingUsers ? (
            <div className="p-12 flex justify-center text-[#3D5451] trce-glass rounded-3xl">
              <Loader2 className="w-6 h-6 animate-spin text-[#061716]" />
            </div>
          ) : isUsersError ? (
            <div className="p-6 bg-red-50 text-red-700 text-xs rounded-2xl border border-red-200">
              Gagal memuat pengguna.
            </div>
          ) : (
            <div className="overflow-x-auto rounded-3xl trce-glass">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-[#061716] text-white font-bold uppercase tracking-wider border-b border-[#061716]">
                    <th className="p-3.5">Nama Pengguna</th>
                    <th className="p-3.5">Kota</th>
                    <th className="p-3.5">Peran Saat Ini</th>
                    <th className="p-3.5 text-right">Ubah Peran</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#0F766E]/20">
                  {users?.map((u) => (
                    <tr key={u.id} className="hover:bg-white/45 transition-colors">
                      <td className="p-3.5 font-bold text-[#061716]">{u.display_name}</td>
                      <td className="p-3.5 text-[#3D5451]">{u.city || '-'}</td>
                      <td className="p-3.5">
                        <Badge
                          variant="outline"
                          className={`text-xs font-bold uppercase rounded-full ${
                            u.role === 'admin'
                              ? 'bg-[#061716] text-white border-[#061716]'
                              : u.role === 'collector'
                                ? 'bg-[#FF7A4D]/50 text-[#061716] border-[#0F766E]/35'
                                : 'bg-[#0F766E]/18 text-[#061716] border-[#0F766E]/35'
                          }`}
                        >
                          {u.role}
                        </Badge>
                      </td>
                      <td className="p-3.5 text-right">
                        <div className="ml-auto w-36">
                          <Select
                            aria-label={`Ubah peran ${u.display_name}`}
                            value={u.role}
                            onChange={(e) =>
                              updateRoleMutation.mutate({
                                userId: u.id,
                                role: e.target.value as UserRole,
                              })
                            }
                            className="min-h-8 py-1 px-2.5 text-xs font-semibold"
                          >
                            <option value="consumer">Consumer</option>
                            <option value="collector">Collector</option>
                            <option value="admin">Admin</option>
                          </Select>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* MODAL: Tambah Titik Kumpul */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#061716]/55 backdrop-blur-md">
          <div className="trce-glass rounded-3xl max-w-lg w-full p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-[#0F766E]/20">
              <div className="flex items-center gap-2 font-bold text-[#061716] text-sm">
                <Building2 className="w-4 h-4 text-[#061716]" />
                <span>Tambah Titik Kumpul Baru</span>
              </div>
              <button
                type="button"
                onClick={() => setIsAddModalOpen(false)}
                className="text-[#3D5451] hover:text-[#061716] p-1 rounded-xl hover:bg-white/60 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateDropPoint} className="space-y-3.5 text-xs">
              <div className="space-y-1">
                <label className="font-bold text-[#061716]">Nama Titik Kumpul *</label>
                <Input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Contoh: Bank Sampah Hijau Lestari"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label htmlFor="drop-point-type" className="font-bold text-[#061716]">
                    Tipe Fasilitas
                  </label>
                  <Select
                    id="drop-point-type"
                    value={type}
                    onChange={(e) => setType(e.target.value as DropPointType)}
                    className="text-xs"
                  >
                    <option value="bank_sampah">Bank Sampah</option>
                    <option value="drop_box">Drop Box Tekstil</option>
                    <option value="community">Komunitas</option>
                    <option value="repair_workshop">Bengkel Jahit</option>
                    <option value="thrift_partner">Mitra Thrift</option>
                    <option value="recycler">Fasilitas Daur Ulang</option>
                  </Select>
                </div>

                <div className="space-y-1">
                  <label className="font-bold text-[#061716]">Kota *</label>
                  <Input
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="Jakarta Selatan"
                    required
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="font-bold text-[#061716]">Alamat Lengkap</label>
                <Input
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Jl. Radio Dalam No. 12"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="font-bold text-[#061716]">Latitude</label>
                  <Input
                    value={latitude}
                    onChange={(e) => setLatitude(e.target.value)}
                    placeholder="-6.2615"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-[#061716]">Longitude</label>
                  <Input
                    value={longitude}
                    onChange={(e) => setLongitude(e.target.value)}
                    placeholder="106.8106"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="font-bold text-[#061716]">Rute yang Diterima *</label>
                <div className="grid grid-cols-2 gap-1.5">
                  {(
                    [
                      'recycle_cellulose',
                      'recycle_synthetic',
                      'downcycle_blend',
                      'manual_sort',
                      'reuse',
                      'repair',
                    ] as RouteType[]
                  ).map((r) => (
                    <label
                      key={r}
                      className="flex items-center gap-1.5 p-2 border border-[#0F766E]/25 rounded-xl cursor-pointer bg-white/50 hover:bg-white/80"
                    >
                      <input
                        type="checkbox"
                        checked={selectedRoutes.includes(r)}
                        onChange={() => toggleRoute(r)}
                        className="rounded text-[#061716] focus-visible:ring-[#0F766E]"
                      />
                      <span className="text-xs font-medium text-[#061716]">
                        {ROUTE_LABELS[r]?.badge || r}
                      </span>
                    </label>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-1">
                <div className="space-y-1">
                  <label className="font-bold text-[#061716]">Jam Operasional</label>
                  <Input value={openingHours} onChange={(e) => setOpeningHours(e.target.value)} />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-[#061716]">Kontak</label>
                  <Input
                    value={contact}
                    onChange={(e) => setContact(e.target.value)}
                    placeholder="0812-xxxx-xxxx"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-[#0F766E]/20">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setIsAddModalOpen(false)}
                >
                  Batal
                </Button>
                <Button
                  type="submit"
                  size="sm"
                  disabled={createPointMutation.isPending}
                  className="bg-[#0F766E] hover:bg-[#0B5B55] text-white font-bold rounded-xl"
                >
                  {createPointMutation.isPending ? 'Menyimpan...' : 'Simpan Titik Kumpul'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
