import * as vscode from 'vscode';
import { TypeDefinitionProvider } from './typeDefinitionProvider';
import { HbsCompletionProvider } from './hbsCompletionProvider';
import { MdCompletionProvider } from './mdCompletionProvider';

export function activate(context: vscode.ExtensionContext) {
    console.log('TypeScript Autocomplete Extension is now active!');

    const typeProvider = new TypeDefinitionProvider();
    const hbsProvider = new HbsCompletionProvider(typeProvider);
    const mdProvider = new MdCompletionProvider(typeProvider);

    context.subscriptions.push(
        vscode.languages.registerCompletionItemProvider(
            { language: 'handlebars' },
            hbsProvider,
            '{{', ' '
        )
    );

    context.subscriptions.push(
        vscode.languages.registerCompletionItemProvider(
            { language: 'markdown' },
            mdProvider,
            '{', ' '
        )
    );

    let disposable = vscode.commands.registerCommand('myExtension.helloWorld', () => {
        vscode.window.showInformationMessage('Hello World from My Extension!');
    });

    context.subscriptions.push(disposable);
}

export function deactivate() {}