import type { CategoryIcon } from '@finance/core';
import {
    BabyIcon,
    BanknoteIcon,
    BriefcaseIcon,
    CarIcon,
    DumbbellIcon,
    FuelIcon,
    Gamepad2Icon,
    GiftIcon,
    GraduationCapIcon,
    HeartPulseIcon,
    HouseIcon,
    LandmarkIcon,
    PawPrintIcon,
    PlaneIcon,
    ReceiptIcon,
    RepeatIcon,
    ScissorsIcon,
    ShapesIcon,
    ShoppingBagIcon,
    ShoppingCartIcon,
    SmartphoneIcon,
    TrendingUpIcon,
    UtensilsIcon,
    type LucideIcon,
} from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

/**
 * Desenho de cada chave de ícone de categoria (categorias-e-tags §2.5). `Record` sobre a união do
 * núcleo: um ícone novo sem desenho quebra a compilação em vez de aparecer vazio.
 */
export const CATEGORY_ICON_GRAPHICS: Readonly<Record<CategoryIcon, LucideIcon>> = {
    home: HouseIcon,
    food: UtensilsIcon,
    groceries: ShoppingCartIcon,
    transport: CarIcon,
    fuel: FuelIcon,
    subscriptions: RepeatIcon,
    shopping: ShoppingBagIcon,
    health: HeartPulseIcon,
    income: BanknoteIcon,
    investments: TrendingUpIcon,
    education: GraduationCapIcon,
    leisure: Gamepad2Icon,
    travel: PlaneIcon,
    pets: PawPrintIcon,
    gifts: GiftIcon,
    bills: ReceiptIcon,
    phone: SmartphoneIcon,
    taxes: LandmarkIcon,
    children: BabyIcon,
    sports: DumbbellIcon,
    personalCare: ScissorsIcon,
    work: BriefcaseIcon,
    other: ShapesIcon,
};

/**
 * Ícone da categoria num quadrado `soft`, como aparece na lista e no detalhe. Decorativo: o nome
 * da categoria, ao lado, é o que o leitor de tela anuncia.
 *
 * @param props.icon Chave do ícone.
 * @param props.className Tamanho do quadrado; o padrão é o da lista.
 * @return O quadrado com o ícone.
 */
export function CategoryIconBadge({ icon, className }: { readonly icon: CategoryIcon; readonly className?: string }): ReactNode {
    const Graphic = CATEGORY_ICON_GRAPHICS[icon];
    return (
        <span aria-hidden="true" className={cn('flex size-7 shrink-0 items-center justify-center rounded-6 bg-soft text-soft-ink [&_svg]:size-4', className)}>
            <Graphic />
        </span>
    );
}
