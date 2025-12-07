import * as vscode from 'vscode';
import * as path from 'path';
import { TypeDefinitionProvider, TypeDefinition } from './typeDefinitionProvider';

export class MdCompletionProvider implements vscode.CompletionItemProvider {
    constructor(private typeProvider: TypeDefinitionProvider) {}

    async provideCompletionItems(
        document: vscode.TextDocument,
        position: vscode.Position,
        token: vscode.CancellationToken,
        context: vscode.CompletionContext
    ): Promise<vscode.CompletionItem[]> {
        const types = await this.typeProvider.getTypeDefinitions();
        const items: vscode.CompletionItem[] = [];

        for (const type of types) {
            const item = new vscode.CompletionItem(type.name, this.getCompletionKind(type.kind));
            item.detail = `${type.kind} from ${path.basename(type.filePath || '')}`;
            item.documentation = this.getDocumentation(type);
            
            // Insert as TypeScript type reference in markdown
            item.insertText = `\`${type.name}\``;
            
            items.push(item);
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