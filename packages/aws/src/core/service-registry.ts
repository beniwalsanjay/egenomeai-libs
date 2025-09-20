import { injectable } from 'inversify';
import { IServiceRegistry, IAwsService } from '../interfaces';
import { AwsServiceType, ServiceRegistryEntry, BaseAwsServiceConfig } from '../types';

/**
 * Service registry implementation for managing AWS services
 */
@injectable()
export class ServiceRegistry implements IServiceRegistry {
  private readonly _services = new Map<AwsServiceType, ServiceRegistryEntry>();

  /**
   * Register a new service
   */
  public register(
    serviceType: AwsServiceType,
    service: IAwsService,
    config: BaseAwsServiceConfig
  ): void {
    const entry: ServiceRegistryEntry = {
      name: serviceType,
      instance: service,
      config,
      initialized: service.isInitialized(),
    };

    this._services.set(serviceType, entry);
  }

  /**
   * Unregister a service
   */
  public unregister(serviceType: AwsServiceType): void {
    const entry = this._services.get(serviceType);
    if (entry) {
      // Cleanup the service before removing
      const service = entry.instance as IAwsService;
      if (service.isInitialized()) {
        service.destroy().catch(error => {
          console.warn(`Failed to cleanup service ${serviceType}:`, error);
        });
      }
    }
    this._services.delete(serviceType);
  }

  /**
   * Get a service instance
   */
  public get<T extends IAwsService>(serviceType: AwsServiceType): T | null {
    const entry = this._services.get(serviceType);
    return entry ? (entry.instance as T) : null;
  }

  /**
   * Check if a service is registered
   */
  public has(serviceType: AwsServiceType): boolean {
    return this._services.has(serviceType);
  }

  /**
   * Get all registered services
   */
  public getAll(): Map<AwsServiceType, ServiceRegistryEntry> {
    return new Map(this._services);
  }

  /**
   * Get service names only
   */
  public getServiceNames(): AwsServiceType[] {
    return Array.from(this._services.keys());
  }

  /**
   * Clear all registered services
   */
  public clear(): void {
    // Cleanup all services before clearing
    for (const [serviceType, entry] of this._services) {
      const service = entry.instance as IAwsService;
      if (service.isInitialized()) {
        service.destroy().catch(error => {
          console.warn(`Failed to cleanup service ${serviceType}:`, error);
        });
      }
    }
    this._services.clear();
  }

  /**
   * Get service registry entry
   */
  public getEntry(serviceType: AwsServiceType): ServiceRegistryEntry | null {
    return this._services.get(serviceType) || null;
  }

  /**
   * Update service initialization status
   */
  public updateInitializationStatus(serviceType: AwsServiceType, initialized: boolean): void {
    const entry = this._services.get(serviceType);
    if (entry) {
      this._services.set(serviceType, {
        ...entry,
        initialized,
      });
    }
  }

  /**
   * Get initialized services only
   */
  public getInitializedServices(): AwsServiceType[] {
    return Array.from(this._services.entries())
      .filter(([, entry]) => entry.initialized)
      .map(([serviceType]) => serviceType);
  }

  /**
   * Get service count
   */
  public size(): number {
    return this._services.size;
  }
}
