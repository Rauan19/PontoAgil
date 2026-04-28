import { DefaultNamingStrategy, NamingStrategyInterface } from 'typeorm';

const toSnakeCase = (str: string): string =>
  str
    .replace(/([A-Z])/g, (g) => `_${g.toLowerCase()}`)
    .replace(/^_/, '')
    .replace(/_{2,}/g, '_');

export class SnakeNamingStrategy
  extends DefaultNamingStrategy
  implements NamingStrategyInterface
{
  tableName(targetName: string, userSpecifiedName: string | undefined): string {
    return userSpecifiedName ?? toSnakeCase(targetName);
  }

  columnName(
    propertyName: string,
    customName: string | undefined,
    embeddedPrefixes: string[],
  ): string {
    const base = embeddedPrefixes.length
      ? `${embeddedPrefixes.join('_')}_${propertyName}`
      : propertyName;
    return customName ?? toSnakeCase(base);
  }

  relationName(propertyName: string): string {
    return toSnakeCase(propertyName);
  }
}
