import * as vscode from 'vscode';
import { TypeDefinitionProvider } from './typeDefinitionProvider';
import { HbsCompletionProvider } from './hbsCompletionProvider';

export function activate(context: vscode.ExtensionContext) {
    console.log('TypeScript Autocomplete Extension is now active!');

    const typeProvider = new TypeDefinitionProvider();
    const hbsProvider = new HbsCompletionProvider(typeProvider);

    context.subscriptions.push(
        vscode.languages.registerCompletionItemProvider(
            { language: 'handlebars' },
            hbsProvider,
            '{{', '.', ' '
        )
    );

    
}

export function deactivate() {}