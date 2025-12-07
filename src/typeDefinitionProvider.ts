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

    async getTypeDefinitions(workspaceFolder?: string): Promise<TypeDefinition[]> {
        const folders = workspaceFolder 
            ? [workspaceFolder] 
            : vscode.workspace.workspaceFolders?.map(f => f.uri.fsPath) || [];

        const allTypes: TypeDefinition[] = [];

        for (const folder of folders) {
            const types = await this.scanFolderForTypes(folder);
            allTypes.push(...types);
        }

        return allTypes;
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

        // Simple regex-based parsing for demonstration
        // In production, you'd use TypeScript Compiler API
        const interfaceRegex = /(?:export\s+)?(?:interface|type)\s+(\w+)/g;
        const classRegex = /(?:export\s+)?class\s+(\w+)/g;
        const enumRegex = /(?:export\s+)?enum\s+(\w+)/g;
        const functionRegex = /(?:export\s+)?(?:function|const)\s+(\w+)\s*[:=]/g;

        let match;
        while ((match = interfaceRegex.exec(content)) !== null) {
            types.push({
                name: match[1],
                kind: 'interface',
                filePath
            });
        }

        while ((match = classRegex.exec(content)) !== null) {
            types.push({
                name: match[1],
                kind: 'class',
                filePath
            });
        }

        while ((match = enumRegex.exec(content)) !== null) {
            types.push({
                name: match[1],
                kind: 'enum',
                filePath
            });
        }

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

    clearCache(): void {
        this.typeCache.clear();
        this.lastModified.clear();
    }
}