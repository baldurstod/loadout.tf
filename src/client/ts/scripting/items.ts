import { Tf2ItemId } from 'harmony-tf2-utils';
import { Map3, Set3 } from 'harmony-utils';
import { Tf2Character, Tf2Effect, Tf2EffectTemplate, Tf2EffectType, Tf2ItemManager, Tf2ItemSource, Tf2ItemTemplate } from 'loadout';

export class Items { // TODO: this should be a static class?
	setCurrentCharacter(character: Tf2Character): void {
		return Tf2ItemManager.setCurrentCharacter(character);
	}

	setLang(lang: string): void {
		return Tf2ItemManager.setLang(lang);
	}

	getItems(): Map3<string, Tf2ItemId, number, Tf2ItemTemplate> {
		return Tf2ItemManager.getItems();
	}

	getItemTemplate(source: Tf2ItemSource, id: string | number, style?: number): Tf2ItemTemplate | null {
		return Tf2ItemManager.getItemTemplate(source, id, style);
	}

	getEffectTemplate(type: Tf2EffectType, id: number): Tf2EffectTemplate | null {
		return Tf2ItemManager.getEffectTemplate(type, id);
	}

	getEffectTemplateById(id: number): [Tf2EffectType, Tf2EffectTemplate] | null {
		return Tf2ItemManager.getEffectTemplateById(id);
	}

	getEffectTemplateBySystem(system: string): [Tf2EffectType, number, Tf2EffectTemplate] | null {
		return Tf2ItemManager.getEffectTemplateBySystem(system);
	}

	getFilteredItems(excluded: { e: number; }): [Map3<string, Tf2ItemId, number, Tf2ItemTemplate>, Map3<string, Tf2ItemId, number, Tf2ItemTemplate>] {
		return Tf2ItemManager.getFilteredItems(excluded);
	}

	getSelectedItems(): Set3<Tf2ItemSource, Tf2ItemId, number> {
		return Tf2ItemManager.getSelectedItems();
	}

	getSelectedEffects(): Set<Tf2Effect> {
		return Tf2ItemManager.getSelectedEffects();
	}

	getConflictingItems(): Set3<Tf2ItemSource, Tf2ItemId, number> {
		return Tf2ItemManager.getConflictingItems();
	}

	initItems(): Promise<void> {
		return Tf2ItemManager.initItems();
	}

	getEffects(type: Tf2EffectType): Map<number, Tf2EffectTemplate> {
		return Tf2ItemManager.getEffects(type);
	}

	getCollections(): Set<string> {
		return Tf2ItemManager.getCollections();
	}

	initWorkshopItems(): Promise<void> {
		return Tf2ItemManager.initWorkshopItems();
	}

	initTournamentMedals(): Promise<void> {
		return Tf2ItemManager.initTournamentMedals();
	}
}
