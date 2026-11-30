import { supabaseAdmin } from '../lib/supabase.js';

export interface IHealthRepository {
  pingDatabase(signal?: AbortSignal): Promise<boolean>;
}

export class HealthRepository implements IHealthRepository {
  async pingDatabase(signal?: AbortSignal): Promise<boolean> {
    try {
      const timeoutSignal = signal ?? AbortSignal.timeout(3000);
      const { error } = await supabaseAdmin
        .from('drop_points')
        .select('id', { head: true, count: 'exact' })
        .abortSignal(timeoutSignal);

      if (error) {
        return false;
      }
      return true;
    } catch {
      // Handled: returns false on timeout (AbortError) or network failure to signal unhealthy DB
      return false;
    }
  }
}

export const healthRepository = new HealthRepository();
