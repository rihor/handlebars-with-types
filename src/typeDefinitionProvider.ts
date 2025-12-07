import * as vscode from 'vscode';
import * as path from 'path';
import * as fs from 'fs';

export interface TypeDefinition {
    name: string;
    kind: string; // 'interface', 'type', 'class', 'enum', 'function'
    properties?: string[];
    methods?: string[];
    filePath?: string;
}

export class TypeDefinitionProvider {
    private typeCache: Map<string, TypeDefinition[]> = new Map();
    private lastModified: Map<string, number> = new Map();

    async getTypeDefinitions(hbsFilePath?: string): Promise<TypeDefinition[]> {
        if (!hbsFilePath) {
            return [];
        }

        const dtsFilePath = this.findCorrespondingDtsFile(hbsFilePath);
        if (!dtsFilePath) {
            return [];
        }

        return await this.parseDtsFile(dtsFilePath);
    }

    private findCorrespondingDtsFile(hbsFilePath: string): string | null {
        const dir = path.dirname(hbsFilePath);
        const baseName = path.basename(hbsFilePath, '.hbs');
        const dtsPath = path.join(dir, `${baseName}.d.ts`);
        
        if (fs.existsSync(dtsPath)) {
            return dtsPath;
        }
        
        return null;
    }

    private async scanFolderForTypes(folderPath: string): Promise<TypeDefinition[]> {
        const dtsFiles = await this.findDtsFiles(folderPath);
        const types: TypeDefinition[] = [];

        for (const filePath of dtsFiles) {
            const fileTypes = await this.parseDtsFile(filePath);
            types.push(...fileTypes);
        }

        return types;
    }

    private async findDtsFiles(folderPath: string): Promise<string[]> {
        const files: string[] = [];
        
        const scan = (dir: string) => {
            const items = fs.readdirSync(dir);
            
            for (const item of items) {
                const fullPath = path.join(dir, item);
                const stat = fs.statSync(fullPath);
                
                if (stat.isDirectory() && !item.startsWith('.') && item !== 'node_modules') {
                    scan(fullPath);
                } else if (item.endsWith('.d.ts')) {
                    files.push(fullPath);
                }
            }
        };

        scan(folderPath);
        return files;
    }

    private async parseDtsFile(filePath: string): Promise<TypeDefinition[]> {
        const stat = fs.statSync(filePath);
        const lastMod = this.lastModified.get(filePath);
        
        if (lastMod === stat.mtimeMs && this.typeCache.has(filePath)) {
            return this.typeCache.get(filePath)!;
        }

        const content = fs.readFileSync(filePath, 'utf8');
        const types: TypeDefinition[] = [];

        // Enhanced regex-based parsing to extract properties
        const interfaceRegex = /(?:export\s+)?interface\s+(\w+)\s*{([^}]*)}/g;
        const typeRegex = /(?:export\s+)?type\s+(\w+)\s*=\s*{([^}]*)}/g;
        const classRegex = /(?:export\s+)?class\s+(\w+)\s*{([^}]*)}/g;
        const enumRegex = /(?:export\s+)?enum\s+(\w+)\s*{([^}]*)}/g;
        const functionRegex = /(?:export\s+)?(?:function|const)\s+(\w+)\s*[:=]/g;

        let match;
        
        // Parse interfaces with properties
        while ((match = interfaceRegex.exec(content)) !== null) {
            const properties = this.extractProperties(match[2]);
            types.push({
                name: match[1],
                kind: 'interface',
                properties,
                filePath
            });
        }

        // Parse type aliases with object properties
        while ((match = typeRegex.exec(content)) !== null) {
            const properties = this.extractProperties(match[2]);
            types.push({
                name: match[1],
                kind: 'type',
                properties,
                filePath
            });
        }

        // Parse classes with properties
        while ((match = classRegex.exec(content)) !== null) {
            const properties = this.extractProperties(match[2]);
            types.push({
                name: match[1],
                kind: 'class',
                properties,
                filePath
            });
        }

        // Parse enums
        while ((match = enumRegex.exec(content)) !== null) {
            const enumValues = this.extractEnumValues(match[2]);
            types.push({
                name: match[1],
                kind: 'enum',
                properties: enumValues,
                filePath
            });
        }

        // Parse functions
        while ((match = functionRegex.exec(content)) !== null) {
            types.push({
                name: match[1],
                kind: 'function',
                filePath
            });
        }

        this.typeCache.set(filePath, types);
        this.lastModified.set(filePath, stat.mtimeMs);
        
        return types;
    }

    private extractProperties(body: string): string[] {
        const properties: string[] = [];
        // Match property names at the start of a line or after whitespace/semicolon
        // More precise regex to avoid matching type names
        const propertyRegex = /^\s*(\w+)\s*:/gm;
        
        let match;
        while ((match = propertyRegex.exec(body)) !== null) {
            properties.push(match[1]);
        }
        
        return properties;
    }

    private extractEnumValues(body: string): string[] {
        const values: string[] = [];
        const valueRegex = /(\w+)\s*[=,]/g;
        
        let match;
        while ((match = valueRegex.exec(body)) !== null) {
            values.push(match[1]);
        }
        
        return values;
    }

    clearCache(): void {
        this.typeCache.clear();
        this.lastModified.clear();
    }
}