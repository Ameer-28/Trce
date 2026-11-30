export function getAdminPassword(): string {
  const pwd = process.env.DEMO_ADMIN_PASSWORD;
  if (!pwd || pwd.trim() === '') {
    throw new Error(
      'Variabel lingkungan DEMO_ADMIN_PASSWORD wajib diisi untuk men-seed akun admin demo (R-105). ' +
      'Kredensial akun admin tidak boleh menggunakan password default atau dipublikasikan ke publik.',
    );
  }
  return pwd.trim();
}

export const DEMO_USERS = [
  {
    id: '11111111-1111-1111-1111-111111111111',
    email: 'consumer@trce.demo',
    get password() {
      return process.env.DEMO_USER_PASSWORD || getAdminPassword();
    },
    display_name: 'Rina Maharani',
    city: 'Jakarta Selatan',
    role: 'consumer' as const,
  },
  {
    id: '22222222-2222-2222-2222-222222222222',
    email: 'collector@trce.demo',
    get password() {
      return process.env.DEMO_USER_PASSWORD || getAdminPassword();
    },
    display_name: 'Pak Dedi Sutisna',
    city: 'Jakarta Pusat',
    role: 'collector' as const,
  },
  {
    id: '33333333-3333-3333-3333-333333333333',
    email: 'admin@trce.demo',
    get password() {
      return getAdminPassword();
    },
    display_name: 'Siti Admin Trce',
    city: 'Jakarta Pusat',
    role: 'admin' as const,
  },
  {
    id: '44444444-4444-4444-4444-444444444444',
    email: 'budi@trce.demo',
    get password() {
      return process.env.DEMO_USER_PASSWORD || getAdminPassword();
    },
    display_name: 'Budi Santoso',
    city: 'Jakarta Selatan',
    role: 'consumer' as const,
  },
];

export function generateProfilesSQL(): string {
  const sqlLines: string[] = [];
  sqlLines.push('\n-- 1. Demo Users (4 akun: Consumer Rina, Collector Pak Dedi, Admin Siti, Consumer Budi)');

  for (const u of DEMO_USERS) {
    sqlLines.push(`
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM auth.users WHERE id = '${u.id}') THEN
    INSERT INTO auth.users (
      instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
      raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
      confirmation_token, recovery_token, email_change_token_new, email_change
    ) VALUES (
      '00000000-0000-0000-0000-000000000000',
      '${u.id}',
      'authenticated',
      'authenticated',
      '${u.email}',
      crypt('${u.password}', gen_salt('bf')),
      now(),
      '{"provider":"email","providers":["email"]}',
      jsonb_build_object('display_name', '${u.display_name}'),
      now(),
      now(),
      '', '', '', ''
    );
  ELSE
    UPDATE auth.users
    SET email = '${u.email}',
        encrypted_password = crypt('${u.password}', gen_salt('bf')),
        raw_user_meta_data = jsonb_build_object('display_name', '${u.display_name}'),
        updated_at = now()
    WHERE id = '${u.id}';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM auth.identities WHERE id = '${u.id}') THEN
    INSERT INTO auth.identities (
      id, user_id, identity_data, provider, provider_id, last_sign_in_at, created_at, updated_at
    ) VALUES (
      '${u.id}',
      '${u.id}',
      format('{"sub":"%s","email":"%s"}', '${u.id}', '${u.email}')::jsonb,
      'email',
      '${u.id}',
      now(),
      now(),
      now()
    );
  END IF;

  -- Ensure public.profiles exists and role is correct
  INSERT INTO public.profiles (id, display_name, city, role, created_at, updated_at)
  VALUES (
    '${u.id}',
    '${u.display_name}',
    '${u.city}',
    '${u.role}',
    now(),
    now()
  ) ON CONFLICT (id) DO UPDATE SET
    display_name = EXCLUDED.display_name,
    city = EXCLUDED.city,
    role = EXCLUDED.role,
    updated_at = now();
END $$;
`);
  }

  return sqlLines.join('\n');
}
