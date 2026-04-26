import type { Provider } from './types';
import type { Capability } from '../canonical/types';

export class ProviderRegistry {
  private providers = new Map<string, Provider>();

  register(provider: Provider): void {
    this.providers.set(provider.id, provider);
  }

  get(id: string): Provider | undefined {
    return this.providers.get(id);
  }

  list(): Provider[] {
    return Array.from(this.providers.values());
  }

  getByCapability(cap: Capability): Provider[] {
    return this.list().filter(p => p.capabilities.includes(cap));
  }
}
