import * as vscode from 'vscode';
import * as path from 'path';
import { TypeDefinitionProvider, TypeDefinition } from './typeDefinitionProvider';

export class HbsCompletionProvider implements vscode.CompletionItemProvider {
    constructor(private typeProvider: TypeDefinitionProvider) {}

    async provideCompletionItems(
        document: vscode.TextDocument,
        position: vscode.Position,
        token: vscode.CancellationToken,
        context: vscode.CompletionContext
    ): Promise<vscode.CompletionItem[]> {
        const lineText = document.lineAt(position.line).text;
        const textBeforeCursor = lineText.substring(0, position.character);
        
        // Get types for the current .hbs file
        const types = await this.typeProvider.getTypeDefinitions(document.uri.fsPath);
        
        // Check if we're inside a handlebars expression and looking for properties
        const propertyMatch = textBeforeCursor.match(/{{\s*(\w+)\.(\w*)$/);
        if (propertyMatch) {
            const typeName = propertyMatch[1];
            const partialProperty = propertyMatch[2];
            return this.getPropertyCompletions(typeName, partialProperty, types);
        }
        
        // Check if we're at the start of a handlebars expression
        const typeMatch = textBeforeCursor.match(/{{\s*(\w*)$/);
        if (typeMatch) {
            return this.getTypeCompletions(typeMatch[1], types);
        }

        return [];
    }

    private getTypeCompletions(partialType: string, types: TypeDefinition[]): vscode.CompletionItem[] {
        const items: vscode.CompletionItem[] = [];

        for (const type of types) {
            if (type.name.toLowerCase().startsWith(partialType.toLowerCase())) {
                const item = new vscode.CompletionItem(type.name, this.getCompletionKind(type.kind));
                item.detail = `${type.kind} from ${path.basename(type.filePath || '')}`;
                item.documentation = this.getDocumentation(type);
                item.insertText = type.name;
                items.push(item);
            }
        }

        return items;
    }

    private getPropertyCompletions(typeName: string, partialProperty: string, types: TypeDefinition[]): vscode.CompletionItem[] {
        const type = types.find(t => t.name === typeName);
        
        if (!type || !type.properties) {
            return [];
        }

        const items: vscode.CompletionItem[] = [];

        for (const property of type.properties) {
            if (property.toLowerCase().startsWith(partialProperty.toLowerCase())) {
                const item = new vscode.CompletionItem(property, vscode.CompletionItemKind.Property);
                item.detail = `Property of ${typeName}`;
                item.insertText = property;
                items.push(item);
            }
        }

        return items;
    }

    private getCompletionKind(kind: string): vscode.CompletionItemKind {
        switch (kind) {
            case 'interface':
            case 'type':
                return vscode.CompletionItemKind.Interface;
            case 'class':
                return vscode.CompletionItemKind.Class;
            case 'enum':
                return vscode.CompletionItemKind.Enum;
            case 'function':
                return vscode.CompletionItemKind.Function;
            default:
                return vscode.CompletionItemKind.Variable;
        }
    }

    private getDocumentation(type: TypeDefinition): string {
        let doc = `**${type.kind}**: ${type.name}\n\n`;
        
        if (type.properties && type.properties.length > 0) {
            doc += '**Properties**:\n';
            for (const prop of type.properties) {
                doc += `- \`${prop}\`\n`;
            }
        }
        
        if (type.methods && type.methods.length > 0) {
            doc += '**Methods**:\n';
            for (const method of type.methods) {
                doc += `- \`${method}\`\n`;
            }
        }
        
        return doc;
    }
}