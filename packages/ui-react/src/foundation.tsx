import * as React from 'react';
/** Shared visual size. Native input size keeps its HTML character-width meaning. */
export type ControlSize = 'sm' | 'default' | 'lg';
/** Public spacing roles, resolved against the current theme. */
export type Space = 'none' | 'text' | 'control' | 'content' | 'section';
/** Theme variables remain live CSS values in the current scope and its portals. */
export type ThemeStyle = React.CSSProperties & {
    [name: `--${string}`]: string | number | undefined;
};
const SizeContext = React.createContext<ControlSize>('default');
const ThemeContext = React.createContext<{
    name?: string;
    style?: ThemeStyle;
}>({});
/** Supplies a local default without overriding explicit control sizes. */
export function ControlSizeProvider({ size, children }: {
    size: ControlSize;
    children: React.ReactNode;
}) {
    return <SizeContext.Provider value={size}>{children}</SizeContext.Provider>;
}
export function useControlSize(size?: ControlSize): ControlSize {
    const inherited = React.useContext(SizeContext);
    return size ?? inherited;
}
/** Projects only presentation into public portal roots. React retains lifecycle ownership. */
export function usePortalTheme() {
    const theme = React.useContext(ThemeContext);
    const size = useControlSize();
    return { 'data-xui-theme': theme.name, 'data-control-size': size, style: theme.style };
}
/** A local theme also follows its React descendants into menus, dialogs and sheets. */
export function ThemeScope({ name, style, children, ...props }: Omit<React.ComponentProps<'div'>, 'style'> & {
    name: string;
    style?: ThemeStyle;
}) {
    if (!/^[a-z][a-z0-9-]*$/.test(name))
        throw new TypeError('ThemeScope name must be a lowercase CSS identifier');
    const parent = React.useContext(ThemeContext);
    const variables = Object.fromEntries(Object.entries({ ...parent.style, ...style }).filter(([key]) => key.startsWith('--'))) as ThemeStyle;
    const theme = { name, style: variables };
    return <ThemeContext.Provider value={theme}><div {...props} data-xui-theme={name} style={style}>{children}</div></ThemeContext.Provider>;
}
export function spaceValue(space: Space): string {
    return space === 'none' ? '0' : `var(--space-${space}-gap)`;
}
const componentParts = {
    button: ['root'], toolbar: ['root', 'group'], field: ['root', 'label', 'control', 'help', 'status'],
    item: ['root', 'content', 'leading', 'body', 'title', 'description', 'metadata', 'actions'],
    metadataList: ['root', 'entry', 'label', 'value'],
    contentWorkspace: ['root', 'panes', 'main', 'inspector'], codeBlock: ['root', 'code'],
    tokenizer: ['root', 'input', 'token', 'remove', 'popup', 'option'],
    input: ['control'], inputGroup: ['root', 'addon', 'action'], select: ['control'], textarea: ['control'],
} as const;
/** Public component names and parts accepted by the theme compiler. */
export type ThemeComponent = keyof typeof componentParts;
export type ComponentThemeRule = {
    [C in ThemeComponent]: {
        component: C;
        part: (typeof componentParts)[C][number];
        variant?: C extends 'button' ? 'primary' | 'secondary' | 'outline' | 'ghost' | 'destructive' | 'link' | 'text' : never;
        size?: C extends 'item' | 'metadataList' | 'contentWorkspace' | 'codeBlock' ? never : ControlSize | 'xs';
        state?: 'hover' | 'pressed' | 'focus-visible' | 'disabled' | 'readOnly' | 'invalid' | (C extends 'item' ? 'selected' : never);
        /** Environment conditions are combined, preserving rule order. */
        when?: {
            pointer?: 'coarse' | 'fine';
            minWidth?: string;
            maxWidth?: string;
        };
        style: ThemeStyle;
    };
}[ThemeComponent];
const states = {
    hover: ':hover:not(:disabled,[aria-disabled="true"],[data-disabled])',
    pressed: ':is(:active,[data-pressed="true"]):not(:disabled,[aria-disabled="true"],[data-disabled])',
    'focus-visible': ':focus-visible',
    disabled: ':is(:disabled,[aria-disabled="true"],[data-disabled])',
    selected: '[data-selected="true"]',
    readOnly: ':is([readonly],[aria-readonly="true"])',
    invalid: ':is([aria-invalid="true"],[data-invalid="true"])',
};
/** Compiles public component/part/state rules to CSS for a stylesheet or build output.
 * Rule order breaks ties. Values use CSS units, including numeric values supplied as strings.
 * No stylesheet is inserted or global theme changed by this function.
 */
export function compileComponentTheme(name: string, rules: readonly ComponentThemeRule[]): string {
    if (!/^[a-z][a-z0-9-]*$/.test(name))
        throw new TypeError('Invalid component theme name');
    const css = rules.map(rule => {
        const parts = componentParts[rule.component] as readonly string[] | undefined;
        if (!parts?.includes(rule.part))
            throw new TypeError('Unknown component theme part');
        if (rule.variant !== undefined && (rule.component !== 'button' || !['primary', 'secondary', 'outline', 'ghost', 'destructive', 'link', 'text'].includes(rule.variant)))
            throw new TypeError('Unknown component theme variant');
        if (rule.size !== undefined && (['item', 'metadataList', 'contentWorkspace', 'codeBlock'].includes(rule.component) || !['sm', 'default', 'lg', 'xs'].includes(rule.size)))
            throw new TypeError('Unknown component theme size');
        if (rule.state !== undefined && (!Object.hasOwn(states, rule.state) || (rule.state === 'selected' && rule.component !== 'item')))
            throw new TypeError('Unknown component theme state');
        const selector = `[data-xui-component="${rule.component}"][data-xui-part="${rule.part}"]`
            + (rule.variant ? `[data-variant="${rule.variant}"]` : '')
            + (rule.size ? `:is([data-control-size="${rule.size}"],[data-size="${rule.size}"])` : '')
            + (rule.state ? states[rule.state] : '');
        const declarations = Object.entries(rule.style).filter(([, value]) => value !== undefined).map(([key, value]) => {
            const property = key.startsWith('--') ? key : key.replace(/[A-Z]/g, letter => '-' + letter.toLowerCase());
            if (!/^(--)?[a-z][a-z0-9-]*$/.test(property) || /[{};<>]/.test(String(value)))
                throw new TypeError('Invalid component theme declaration');
            if (typeof value === 'number' && value !== 0 && !key.startsWith('--') && !['fontWeight', 'lineHeight', 'opacity', 'order', 'zIndex', 'flexGrow', 'flexShrink', 'zoom'].includes(key))
                throw new TypeError('Use a CSS unit for dimensional theme values');
            return `${property}:${value}`;
        });
        let result = `${selector}{${declarations.join(';')}}`;
        if (rule.when) {
            const conditions = [];
            for (const [key, value] of Object.entries(rule.when)) {
                if (key === 'pointer' && (value === 'coarse' || value === 'fine'))
                    conditions.push(`(pointer:${value})`);
                else if ((key === 'minWidth' || key === 'maxWidth') && /^\d+(?:\.\d+)?(?:px|rem|em)$/.test(value))
                    conditions.push(`(${key === 'minWidth' ? 'min' : 'max'}-width:${value})`);
                else
                    throw new TypeError('Unknown component theme condition');
            }
            if (conditions.length)
                result = `@media ${conditions.join(' and ')}{${result}}`;
        }
        return result;
    });
    return `@layer product-overrides{@scope ([data-xui-theme="${name}"]) to ([data-xui-theme]){${css.join('\n')}}}\n`;
}
