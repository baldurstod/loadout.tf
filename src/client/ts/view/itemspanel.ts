import { Repository } from 'harmony-3d';
import { OptionsManager, OptionsManagerEvent, OptionsManagerEvents, OptionValue, ShortcutHandler } from 'harmony-browser-utils';
import { sortAlphabeticalReverseSVG, sortAlphabeticalSVG } from 'harmony-svg';
import { Tf2ItemId } from 'harmony-tf2-utils';
import { createElement, defineHarmonyRadio, defineHarmonySwitch, defineHarmonyToggleButton, display, HarmonySwitchChange, hide, HTMLHarmonyRadioElement, HTMLHarmonySwitchElement, HTMLHarmonyToggleButtonElement, I18n, show, toggle } from 'harmony-ui';
import { Map3 } from 'harmony-utils';
import { ItemFilterAttribute, SortDirection, SortField, Tf2CharacterManager, Tf2Class, Tf2Item, Tf2ItemManager, Tf2ItemSortDirection, Tf2ItemSource, Tf2ItemTemplate, Tf2LoadoutController } from 'loadout';
import itemCSS from '../../css/item.css';
import itemPanelCSS from '../../css/itempanel.css';
import { inventoryPath } from '../constants';
import { Controller, SetItemFilter } from '../controller';
import { Panel } from '../enums';
import { SfmItemRepository } from '../repositories/sfmitemrepository';
import { DynamicPanel } from './dynamicpanel';
import { ItemManagerItem } from './itemmanageritem';
import { PaintPanel } from './paintpanel';
import { PresetsPanel } from './presetspanel';
import { RepositoriesPanel } from './repositoriespanel';
import { SheenPanel } from './sheenpanel';
import { WarpaintPanel } from './warpaintpanel';
import { WeaponEffectPanel } from './weaponeffectpanel';
export { ItemManagerItem } from './itemmanageritem';

export class ItemsPanel extends DynamicPanel {
	#htmlActiveItems?: HTMLElement;
	//#htmlFiltersContainer?: HTMLElement;
	#htmlNameFilterContainer?: HTMLElement;
	#htmlItemsContainer?: HTMLElement;
	#htmlItemsContainerSpacer?: HTMLElement;
	//#htmlSortType?: HTMLSelectElement;
	#filterInputDataList?: HTMLDataListElement;
	#htmlFilterCollection?: HTMLSelectElement;
	#htmlFilterInput?: HTMLInputElement;
	#htmlConflictingItems?: HTMLElement;
	#htmlExcludedItems?: HTMLElement;
	#htmlWorkshopInfo?: HTMLElement;
	#presetsPanel = new PresetsPanel();
	#paintPanel = new PaintPanel();
	#sheenPanel = new SheenPanel();
	#repositoriesPanel = new RepositoriesPanel();
	#weaponEffectPanel = new WeaponEffectPanel();
	#warpaintPanel = new WarpaintPanel();
	#updatingPresets = false;
	#htmlItems = new Map3<Tf2ItemSource, Tf2ItemId, number, ItemManagerItem>();
	#htmlCollapsableFiltersContainer?: HTMLElement;
	#htmlSortDirection?: HTMLHarmonyToggleButtonElement;
	#htmlSource?: HTMLHarmonyRadioElement;
	#htmlSortField?: HTMLSelectElement;
	#source: Tf2ItemSource = 'tf2';

	constructor() {
		super(Panel.Items, [itemPanelCSS, itemCSS]);
		hide(this.getShadowRoot());
		this.#initListeners();
	}

	#initListeners(): void {
		Tf2LoadoutController.addEventListener('itemsloaded', () => this.#refreshItems());
		Tf2LoadoutController.addEventListener('sfmitemsloaded', () => this.#refreshItems());
		Tf2LoadoutController.addEventListener('filtersupdated', () => this.#refreshItems());
		Tf2LoadoutController.addEventListener('setitemfilter', (event: Event) => this.#setItemFilter((event as CustomEvent<SetItemFilter>).detail));
		Tf2LoadoutController.addEventListener('itemadded', (event: Event) => this.#handleItemAddedRemoved((event as CustomEvent<Tf2Item>).detail, true));
		Tf2LoadoutController.addEventListener('itemremoved', (event: Event) => this.#handleItemAddedRemoved((event as CustomEvent<Tf2Item>).detail, false));
		Controller.addEventListener('paintclick', (event: Event) => this.#handlePaintClick((event as CustomEvent<Tf2ItemTemplate>).detail));
		Controller.addEventListener('sheenclick', (event: Event) => this.#handleSheenClick((event as CustomEvent<Tf2ItemTemplate>).detail));
		Controller.addEventListener('weaponeffectclick', (event: Event) => this.#handleWeaponEffectClick((event as CustomEvent<Tf2ItemTemplate>).detail));
		Controller.addEventListener('warpaintclick', (event: Event) => this.#handleWarpaintClick((event as CustomEvent<Tf2ItemTemplate>).detail));
		Controller.addEventListener('repositoryadded', (event: Event) => this.#handleRepositoryAdded((event as CustomEvent<Repository>).detail));

		OptionsManagerEvents.addEventListener('app.css.variables.item-manager-item-size', () => this.#refreshItems());

		Controller.addEventListener('selectcharacter', () => {
			this.#warpaintPanel.hide();
		});
	}

	protected override initHTML(): void {
		defineHarmonySwitch();
		defineHarmonyRadio();
		defineHarmonyToggleButton();
		const shadowRoot = this.getShadowRoot();

		createElement('div', {
			class: 'line-active',
			parent: shadowRoot,
			childs: [
				this.#htmlActiveItems = createElement('div', {
					class: 'active-items',
				}),
				createElement('div', {
					class: 'preset-button',
					i18n: '#presets',
					$click: () => toggle(this.#presetsPanel.getHTMLElement()),
				}),
			],
		});

		let htmlTypeRadio: HTMLHarmonyRadioElement;
		let htmlSwitchFilterPerClass: HTMLHarmonySwitchElement;
		let htmlShowHalloween: HTMLHarmonySwitchElement;
		let htmlShowPaintable: HTMLHarmonySwitchElement;
		let htmlSfmUniverse: HTMLSelectElement;
		let htmlSfmModel: HTMLSelectElement;
		let htmlShowWarpaintable: HTMLHarmonySwitchElement;
		let htmlCollapsableFiltersButton: HTMLHarmonySwitchElement;

		this.#htmlCollapsableFiltersContainer = createElement('div', {
			class: 'line-filters',
			parent: shadowRoot,
			childs: [
				createElement('div', {
					class: 'filter-misc-container',
					childs: [
						this.#htmlSource = createElement('harmony-radio', {
							childs: [
								createElement('button', { 'i18n': '#items', value: 'items', attributes: { selected: '' } }),
								createElement('button', {
									'i18n': '#tournament_medals',
									value: 'tournament',
									$change: event => Tf2LoadoutController.dispatchEvent('setitemfilter', { detail: { attribute: ItemFilterAttribute.TournamentMedals, value: (event as CustomEvent).detail.state } }),
								}),
								createElement('button', {
									'i18n': '#workshop',
									value: 'workshop',
									$change: event => this.#setWorkshopFilter((event as CustomEvent).detail.state),
								}),
								createElement('button', {
									'i18n': '#sfm',
									value: 'sfm_workshop',
									$change: event => Tf2LoadoutController.dispatchEvent('setitemfilter', { detail: { attribute: ItemFilterAttribute.SfmWorkshop, value: (event as CustomEvent).detail.state } }),
								}),
							],
							$change: event => {
								const sources: Record<string, Tf2ItemSource> = { items: 'tf2', tournament: 'tf2', workshop: 'tf2workshop', sfm_workshop: 'sfmworkshop' };
								if ((event as CustomEvent).detail.state) {
									void this.#setSource(sources[(event as CustomEvent).detail.value]!);
								}
							},
						}),
						htmlTypeRadio = createElement('harmony-radio', {
							class: 'no-sfm-filter',
							attributes: { multiple: '1' },
							childs: [
								createElement('button', {
									i18n: '#medals',
									value: 'medals',
									$change: event => {
										OptionsManager.setItem('app.items.filter.displaymedals', (event as CustomEvent).detail.state);
										Tf2LoadoutController.dispatchEvent('setitemfilter', { detail: { attribute: ItemFilterAttribute.DisplayMedals, value: (event as CustomEvent).detail.state } });
									},
								}),
								createElement('button', {
									i18n: '#weapons',
									value: 'weapons',
									$change: event => {
										OptionsManager.setItem('app.items.filter.displayweapons', (event as CustomEvent).detail.state);
										Tf2LoadoutController.dispatchEvent('setitemfilter', { detail: { attribute: ItemFilterAttribute.DisplayWeapons, value: (event as CustomEvent).detail.state } });
									},
								}),
								createElement('button', {
									i18n: '#cosmetics',
									value: 'cosmetics',
									$change: event => {
										OptionsManager.setItem('app.items.filter.displaycosmetics', (event as CustomEvent).detail.state);
										Tf2LoadoutController.dispatchEvent('setitemfilter', { detail: { attribute: ItemFilterAttribute.DisplayCosmetics, value: (event as CustomEvent).detail.state } });
									},
								}),
								createElement('button', {
									i18n: '#taunts',
									value: 'taunts',
									$change: event => {
										OptionsManager.setItem('app.items.filter.displaytaunts', (event as CustomEvent).detail.state);
										Tf2LoadoutController.dispatchEvent('setitemfilter', { detail: { attribute: ItemFilterAttribute.DisplayTaunts, value: (event as CustomEvent).detail.state } });
									},
								}),
							],
						}),
						createElement('harmony-radio', {
							class: 'no-sfm-filter',
							attributes: { multiple: '1' },
							childs: [
								createElement('button', {
									i18n: '#one_class',
									value: 'one',
									attributes: { selected: '' },
									$change: event => Tf2LoadoutController.dispatchEvent('setitemfilter', { detail: { attribute: ItemFilterAttribute.ShowOneClass, value: (event as CustomEvent).detail.state } }),
								}),
								createElement('button', {
									i18n: '#multi_classes',
									value: 'multi',
									attributes: { selected: '' },
									$change: event => Tf2LoadoutController.dispatchEvent('setitemfilter', { detail: { attribute: ItemFilterAttribute.ShowMultiClass, value: (event as CustomEvent).detail.state } }),
								}),
								createElement('button', {
									i18n: '#all_classes',
									value: 'all',
									attributes: { selected: '' },
									$change: event => Tf2LoadoutController.dispatchEvent('setitemfilter', { detail: { attribute: ItemFilterAttribute.ShowAllClass, value: (event as CustomEvent).detail.state } }),
								})
							],
						}),
						createElement('harmony-switch', {
							class: 'large no-sfm-filter',
							'data-i18n': '#show_selected_items_only',
							$change: event => Tf2LoadoutController.dispatchEvent('setitemfilter', { detail: { attribute: ItemFilterAttribute.Selected, value: (event.target as HTMLHarmonySwitchElement).state as boolean } }),
						}),
						createElement('harmony-switch', {
							attributes: {
								ternary: 'true',
								state: 'undefined',
							},
							class: 'large no-sfm-filter',
							'data-i18n': '#hide_conflicting_items',
							state: undefined,
							$change: event => Tf2LoadoutController.dispatchEvent('setitemfilter', { detail: { attribute: ItemFilterAttribute.HideConflict, value: (event.target as HTMLHarmonySwitchElement).state } }),
						}),
						htmlSwitchFilterPerClass = createElement('harmony-switch', {
							class: 'large no-sfm-filter',
							'data-i18n': '#dont_filter_per_class',
							$change: event => Tf2LoadoutController.dispatchEvent('setitemfilter', { detail: { attribute: ItemFilterAttribute.DoNotFilterPerClass, value: (event.target as HTMLHarmonySwitchElement).state as boolean } }),
						}),
						htmlShowHalloween = createElement('harmony-switch', {
							attributes: {
								ternary: 'true',
							},
							class: 'large no-sfm-filter',
							'data-i18n': '#show_halloween_restricted_items',
							$change: event => {
								OptionsManager.setItem('app.items.filter.halloween', (event as CustomEvent<HarmonySwitchChange>).detail.state);
								Tf2LoadoutController.dispatchEvent('setitemfilter', { detail: { attribute: ItemFilterAttribute.Halloween, value: (event as CustomEvent<HarmonySwitchChange>).detail.state } });
							},
						}),
						htmlShowPaintable = createElement('harmony-switch', {
							attributes: {
								ternary: 'true',
							},
							class: 'large no-sfm-filter',
							'data-i18n': '#show_paintable_items',
							$change: event => {
								OptionsManager.setItem('app.items.filter.paintable', ((event as CustomEvent<HarmonySwitchChange>).detail.state));
								Tf2LoadoutController.dispatchEvent('setitemfilter', { detail: { attribute: ItemFilterAttribute.Paintable, value: (event.target as HTMLHarmonySwitchElement).state } });
							},
						}),
						htmlShowWarpaintable = createElement('harmony-switch', {
							attributes: {
								ternary: 'true',
							},
							class: 'large no-sfm-filter',
							'data-i18n': '#show_warpaintable_items',
							$change: event => {
								OptionsManager.setItem('app.items.filter.warpaintable', (event as CustomEvent).detail.state);
								Tf2LoadoutController.dispatchEvent('setitemfilter', { detail: { attribute: ItemFilterAttribute.Warpaintable, value: (event as CustomEvent<HarmonySwitchChange>).detail.state } });
							},
						}),
					],
				}),
				createElement('div', {
					class: 'filter-misc-container',
					childs: [
						createElement('div', {
							class: 'filter3',
							childs: [
								this.#htmlSortField = createElement('select', {
									class: 'capitalize',
									$change: (event: Event) => {
										OptionsManager.setItem('app.items.sort.field.' + this.#source, (event.target as HTMLSelectElement).value);
									},
								}),
								htmlSfmUniverse = createElement('select', {
									class: 'capitalize sfm-filter',
									hidden: true,
									$change: (event: Event) => {
										OptionsManager.setItem('app.items.filter.sfm.universe', (event.target as HTMLSelectElement).value);
									},
								}),
								htmlSfmModel = createElement('select', {
									class: 'capitalize sfm-filter',
									hidden: true,
									$change: (event: Event) => {
										OptionsManager.setItem('app.items.filter.sfm.models', (event.target as HTMLSelectElement).value);
									},
								}),
								this.#htmlFilterCollection = createElement('select', {
									class: 'capitalize no-sfm-filter',
									$change: (event: Event) => OptionsManager.setItem('app.items.filter.collection', (event.target as HTMLSelectElement).value),
								}),
								this.#htmlSortDirection = createElement('harmony-toggle-button', {
									//class: 'no-sfm-filter',
									childs: [
										createElement('div', {
											slot: 'on',
											innerHTML: sortAlphabeticalSVG,
										}),
										createElement('div', {
											slot: 'off',
											innerHTML: sortAlphabeticalReverseSVG,
										}),
									],
									$change: (event: Event) => OptionsManager.setItem('app.items.sort.direction.' + this.#source, (event.target as HTMLHarmonyToggleButtonElement).state ? 'ascending' : 'descending'),
								}),
							]
						}),
					],
				}),
			]
		});

		function fillSelect(optionName: string, select: HTMLSelectElement): void {
			void OptionsManager.getList(optionName).then(universeList => {
				if (universeList) {
					select.innerText = '';
					for (const currency of universeList) {
						createElement('option', {
							parent: select,
							innerText: String(currency),
						})
					}
					select.value = OptionsManager.getItem(optionName) as string;
				}
			});
		}

		fillSelect('app.items.filter.sfm.universe', htmlSfmUniverse);
		fillSelect('app.items.filter.sfm.models', htmlSfmModel);

		const setNameFilter = (name: string): void => {
			OptionsManager.setItem('app.items.filter.text', name);
			Tf2LoadoutController.dispatchEvent('setitemfilter', { detail: { attribute: ItemFilterAttribute.Name, value: name.toLowerCase().trim() } });
		}

		const setCollectionFilter = (collection: string): void => {
			OptionsManager.setItem('app.items.filter.collection', collection);
			Tf2LoadoutController.dispatchEvent('setitemfilter', { detail: { attribute: ItemFilterAttribute.Collection, value: collection } });
		}

		this.#htmlNameFilterContainer = createElement('div', {
			class: 'line-name-filter',
			parent: shadowRoot,
			childs: [
				this.#filterInputDataList = createElement('datalist', {
					id: 'filter-input-datalist'
				}),
				this.#htmlFilterInput = createElement('input', {
					class: 'filter-text',
					list: 'filter-input-datalist',
					$change: (event: Event) => setNameFilter((event.target as HTMLInputElement).value),
					$keyup: (event: Event) => setNameFilter((event.target as HTMLInputElement).value),
					$keydown: (event: Event) => event.stopPropagation(),
				}),
				htmlCollapsableFiltersButton = createElement('harmony-switch', {
					class: 'item-manager-display-filters width200px item-manager-display-filters-button',
					'data-i18n': '#display_filters',
					$change: (event: Event) => OptionsManager.setItem('app.items.displayfilters', (event.target as HTMLHarmonySwitchElement).state),
				}),
			],
		});


		this.#htmlItemsContainer = createElement('div', {
			class: 'items',
			parent: shadowRoot,
			attributes: {
				tabindex: '1',
			},
			child: this.#htmlItemsContainerSpacer = createElement('div', { style: 'width:10000rem', }),// This element force items to use as much width as they can
		});
		this.#htmlItemsContainer.addEventListener('scroll', () => this.#handleItemsScroll(), { passive: true });

		ShortcutHandler.addContext('loadout', this.#htmlItemsContainer);
		new ResizeObserver(() => this.#refreshItems()).observe(this.#htmlItemsContainer);

		this.#htmlConflictingItems = createElement('div', {
			class: 'conflicting-items',
			parent: shadowRoot,
			i18n: '#interfere_warning',
			hidden: true,
		});
		this.#htmlExcludedItems = createElement('div', {
			class: 'excluded-items',
			parent: shadowRoot,
			i18n: '#items_excluded',
			hidden: true,
		});
		this.#htmlWorkshopInfo = createElement('div', {
			class: 'workshop-info',
			parent: shadowRoot,
			i18n: {
				innerHTML: '#workshop_info'
			},
			hidden: true,
		});
		//this.#htmlItemSelectorPanelInterfere = createElement('div', { class: 'item-manager-interfere', i18n: '#interfere_warning', hidden: true }),

		this.getShadowRoot().append(
			this.#presetsPanel.getHTMLElement(),
			this.#paintPanel.getHTMLElement(),
			this.#sheenPanel.getHTMLElement(),
			this.#repositoriesPanel.getHTMLElement(),
			this.#weaponEffectPanel.getHTMLElement(),
			this.#warpaintPanel.getHTMLElement(),
		);

		OptionsManagerEvents.addEventListener('app.items.displayfilters', (event: Event) => { const value = (event as CustomEvent<OptionsManagerEvent<boolean>>).detail.value; htmlCollapsableFiltersButton.state = value; this.#htmlCollapsableFiltersContainer!.style.maxHeight = value ? '400px' : '0px' });

		//OptionsManagerEvents.addEventListener('app.items.filter.restoretext', (event: Event) => { if ((event as CustomEvent<OptionsManagerEvent<string>>).detail.value) { this.#htmlFilterInput!.value = OptionsManager.getItem('app.items.filter.text'); } });
		const populateName = (): void => {
			if (OptionsManager.getItem('app.items.filter.restoretext')) {
				const textFilter = OptionsManager.getItem('app.items.filter.text') as string;
				this.#htmlFilterInput!.value = textFilter;
				setNameFilter(textFilter);
			}
		};
		OptionsManagerEvents.addEventListener('app.items.filter.restoretext', () => populateName());
		OptionsManagerEvents.addEventListener('app.items.filter.text', () => populateName());

		OptionsManagerEvents.addEventListener('app.items.filter.displaymedals', (event: Event) => { const value = (event as CustomEvent<OptionsManagerEvent<boolean>>).detail.value; htmlTypeRadio.select('medals', value); /*this.#setFilterMedals(value); */ });
		OptionsManagerEvents.addEventListener('app.items.filter.displayweapons', (event: Event) => { const value = (event as CustomEvent<OptionsManagerEvent<boolean>>).detail.value; htmlTypeRadio.select('weapons', value); /*this.#setFilterWeapons(value);*/ });
		OptionsManagerEvents.addEventListener('app.items.filter.displaycosmetics', (event: Event) => { const value = (event as CustomEvent<OptionsManagerEvent<boolean>>).detail.value; htmlTypeRadio.select('cosmetics', value);/* this.#setFilterCosmetics(value);*/ });
		OptionsManagerEvents.addEventListener('app.items.filter.displaytaunts', (event: Event) => { const value = (event as CustomEvent<OptionsManagerEvent<boolean>>).detail.value; htmlTypeRadio.select('taunts', value); /*this.#setFilterTaunts(value); */ });

		OptionsManagerEvents.addEventListener('app.items.filter.filterallclass', (event: Event) => { const value = (event as CustomEvent<OptionsManagerEvent<boolean | undefined>>).detail.value; htmlSwitchFilterPerClass.state = value; /*this.#applyFilter();*/ });

		OptionsManagerEvents.addEventListener('app.items.filter.sfm.universe', (event: Event) => {
			const universe = (event as CustomEvent<OptionsManagerEvent<string>>).detail.value;
			Tf2LoadoutController.dispatchEvent('setitemfilter', { detail: { attribute: ItemFilterAttribute.SfmUniverse, value: universe } });
			this.#refreshItems();
		});

		OptionsManagerEvents.addEventListener('app.items.filter.sfm.models', (event: Event) => {
			const models = (event as CustomEvent<OptionsManagerEvent<string>>).detail.value;
			Tf2LoadoutController.dispatchEvent('setitemfilter', { detail: { attribute: ItemFilterAttribute.SfmModel, value: models } });
			this.#refreshItems();
		});

		OptionsManagerEvents.addEventListener('app.items.filter.collection', (event: Event) => {
			const collectionFilter = (event as CustomEvent<OptionsManagerEvent<string>>).detail.value;
			this.#htmlFilterCollection!.value = collectionFilter;
			setCollectionFilter(collectionFilter);
		});
		OptionsManagerEvents.addEventListener('app.items.filter.collection.sort.type', () => this.#refreshItems());

		const sortDirection = (event: CustomEvent<OptionsManagerEvent<OptionValue>>): void => {
			const source = event.detail.wildcard as Tf2ItemSource;
			const direction = event.detail.value as SortDirection;
			const ascending = direction === 'ascending';

			if (source === this.#source) {
				this.#htmlSortDirection!.state = ascending;
			}

			Tf2LoadoutController.dispatchEvent('setitemsortdirection', { detail: { source, direction } as Tf2ItemSortDirection });
			this.#refreshItems();
		}
		OptionsManagerEvents.addEventListener('app.items.sort.direction.*', sortDirection);

		const sortField = (event: CustomEvent<OptionsManagerEvent<OptionValue>>): void => {
			const source = event.detail.wildcard as Tf2ItemSource;
			const field = event.detail.value as SortField;

			if (source === this.#source) {
				this.#htmlSortField!.value = field;
			}

			Tf2LoadoutController.dispatchEvent('setitemsortfield', { detail: { source, field } });
			this.#refreshItems();
		}
		OptionsManagerEvents.addEventListener('app.items.sort.field.*', sortField);

		//OptionsManagerEvents.addEventListener('app.items.warpaints.sort.type', (event: Event) => this.#htmlWarpaintsSortType.value = (event as CustomEvent<OptionsManagerEvent<string>>).detail.value);
		//OptionsManagerEvents.addEventListener('app.items.warpaints.sort.ascending', (event: Event) => this.#htmlWarpaintsSortDirection.state = ascending);

		OptionsManagerEvents.addEventListener('app.items.filter.halloween', (event: Event) => {
			htmlShowHalloween.state = (event as CustomEvent<OptionsManagerEvent<boolean | undefined>>).detail.value;
			Tf2LoadoutController.dispatchEvent('setitemfilter', { detail: { attribute: ItemFilterAttribute.Halloween, value: htmlShowHalloween.state = (event as CustomEvent<OptionsManagerEvent<boolean>>).detail.value } });
		});
		OptionsManagerEvents.addEventListener('app.items.filter.paintable', (event: Event) => {
			htmlShowPaintable.state = (event as CustomEvent<OptionsManagerEvent<boolean | undefined>>).detail.value;
			Tf2LoadoutController.dispatchEvent('setitemfilter', { detail: { attribute: ItemFilterAttribute.Paintable, value: (event as CustomEvent<OptionsManagerEvent<boolean>>).detail.value } });
		});
		OptionsManagerEvents.addEventListener('app.items.filter.warpaintable', (event: Event) => {
			htmlShowWarpaintable.state = (event as CustomEvent<OptionsManagerEvent<boolean | undefined>>).detail.value;
			Tf2LoadoutController.dispatchEvent('setitemfilter', { detail: { attribute: ItemFilterAttribute.Warpaintable, value: (event as CustomEvent<OptionsManagerEvent<boolean>>).detail.value } });
		});
		//OptionsManagerEvents.addEventListener('app.items.filter.*', () => this.#refreshItems());

		void this.#setSource('tf2');
	}

	#refreshItems(): void {
		// Ensure html is initialized
		this.getHTMLElement();
		//this.#htmlItemsContainer!.replaceChildren();
		for (const [, , , htmlItem] of this.#htmlItems) {
			hide(htmlItem);
		}

		const selectedItems = Tf2ItemManager.getSelectedItems();
		const excludedItems = { e: 0 };
		const [items, conflictingItems] = Tf2ItemManager.getFilteredItems(excludedItems);

		const w = this.#htmlItemsContainer!.clientWidth;
		const elementSize = OptionsManager.getItem('app.css.variables.item-manager-item-size') as number ?? 150;
		const columns = w / elementSize;
		const offset = (columns % 1) * elementSize / 2;

		let row = 0;
		let column = 0;
		for (const [source, id, style, item] of items) {
			let htmlItem = this.#htmlItems.get(source, id, style);
			if (htmlItem) {
				//this.#htmlItemsContainer?.append(htmlItem);
				show(htmlItem);
			} else {
				htmlItem = createElement('item-manager-item', {
					properties: {
						item: item,
					},
					//parent: this.#htmlItemsContainer,
					$click: (event: Event) => {
						if (event.currentTarget == event.target) {
							Controller.dispatchEvent('itemclicked', { detail: item });
						}
					},
				}) as ItemManagerItem;

				this.#htmlItems.set(source, id, style, htmlItem);
			}
			htmlItem?.classList.remove('conflicting');

			htmlItem.style.position = 'absolute';
			htmlItem.top = row * elementSize;
			htmlItem.left = column * elementSize + offset;
			htmlItem.style.top = `${htmlItem.top}px`;
			htmlItem.style.left = `${htmlItem.left}px`;

			if (selectedItems.has(source, id, style)) {
				htmlItem?.classList.add('item-selected');
			} else {
				htmlItem?.classList.remove('item-selected');
				if (conflictingItems.has(source, id, style)) {
					htmlItem?.classList.add('conflicting');
				}
			}

			++column;
			if (column + 1 > columns) {
				// Wrap to the next row
				column = 0;
				++row;
			}
		}

		this.#htmlItemsContainerSpacer!.style.height = `${row * elementSize + 200}px`;


		this.#refreshActiveListAndConflicts();
		this.#updateFilters();
		this.#setFilteredItems(excludedItems.e);
	}

	#setItemFilter(filter: SetItemFilter): void {
		if (filter.attribute == ItemFilterAttribute.SfmWorkshop && this.#htmlCollapsableFiltersContainer) {
			for (const elem of this.#htmlCollapsableFiltersContainer?.getElementsByClassName('no-sfm-filter')) {
				display(elem as HTMLElement, !(filter.value as boolean));
			}
			for (const elem of this.#htmlCollapsableFiltersContainer?.getElementsByClassName('sfm-filter')) {
				display(elem as HTMLElement, (filter.value as boolean));
			}
		}
	}

	#refreshActiveListAndConflicts(): void {
		const selectedItems = Tf2ItemManager.getSelectedItems();
		const conflictingItems = Tf2ItemManager.getConflictingItems();

		// Set conficting for the item list
		for (const [source, id, style, htmlItem] of this.#htmlItems) {
			if (conflictingItems.has(source, id, style)) {
				htmlItem?.classList.add('item-interfere');
			} else {
				htmlItem?.classList.remove('item-interfere');
			}
		}

		if (conflictingItems.size > 0) {
			show(this.#htmlConflictingItems);
		} else {
			hide(this.#htmlConflictingItems);
		}

		// Add active items icons
		this.#htmlActiveItems?.replaceChildren();
		for (const [source, id, style] of selectedItems) {
			const template = Tf2ItemManager.getItemTemplate(source, id, style);
			if (template) {

				const imageInventory = template.imageInventory;
				let src = '';
				if (imageInventory) {
					if (imageInventory && imageInventory.startsWith('http')) {
						src = imageInventory;
					} else {
						src = inventoryPath + imageInventory.toLowerCase() + '.png';
					}
				}

				const htmlActiveItem = createElement('img', {
					class: 'active-item',
					parent: this.#htmlActiveItems,
					src: src,
					$click: () => Controller.dispatchEvent('itemclicked', { detail: template }),
				});

				if (conflictingItems.has(source, id, style)) {
					htmlActiveItem?.classList.add('item-interfere');
				} else {
					htmlActiveItem?.classList.remove('item-interfere');
				}

			}
		}
	}

	#handleItemAddedRemoved(item: Tf2Item, added: boolean): void {
		const htmlItem = this.#htmlItems.get(item.source, item.id, item.style);
		if (added) {
			htmlItem?.classList.add('item-selected');
		} else {
			htmlItem?.classList.remove('item-selected');
		}
		this.#refreshActiveListAndConflicts();
	}

	#handlePaintClick(template: Tf2ItemTemplate): void {
		/*
		const htmlItem = this.#htmlItems.get(item.id);
		if (added) {
			htmlItem?.classList.add('item-selected');
		} else {
			htmlItem?.classList.remove('item-selected');
		}
		this.#refreshActiveListAndConflicts();
		*/
		//show(this.#paintPanel.getHTMLElement());
		const character = Tf2CharacterManager.getCurrentCharacter();
		if (!character) {
			return;
		}
		const item = character.getItemById(template.source, template.id, template.style);
		if (item) {
			this.#paintPanel.selectPaint(item);
		}
	}

	#handleSheenClick(template: Tf2ItemTemplate): void {
		const character = Tf2CharacterManager.getCurrentCharacter();
		if (!character) {
			return;
		}
		const item = character.getItemById(template.source, template.id, template.style);
		if (item) {
			this.#sheenPanel.selectSheen(item);
		}
	}

	#handleWeaponEffectClick(template: Tf2ItemTemplate): void {
		const character = Tf2CharacterManager.getCurrentCharacter();
		if (!character) {
			return;
		}
		const item = character.getItemById(template.source, template.id, template.style);
		if (item) {
			this.#weaponEffectPanel.selectEffect(item);
		}
	}

	#handleWarpaintClick(template: Tf2ItemTemplate): void {
		Controller.dispatchEvent('initwarpaints');
		const character = Tf2CharacterManager.getCurrentCharacter();
		if (!character) {
			return;
		}

		if (character.characterClass == Tf2Class.CompareWarpaints) {
			const items: Tf2Item[] = [];
			for (const [, , , item] of character.items) {
				items.push(item);
			}
			this.#warpaintPanel.selectWarpaint(items);
		} else {
			const item = character.getItemById(template.source, template.id, template.style);
			if (item) {
				this.#warpaintPanel.selectWarpaint([item]);
			}
		}
	}

	#handleRepositoryAdded(repository: Repository): void {
		if (repository instanceof SfmItemRepository) {
			this.#repositoriesPanel.addRepository(repository);
		}
	}

	#updateFilters(): void {
		const collections = Tf2ItemManager.getCollections();

		const sortType = OptionsManager.getItem('app.items.filter.collection.sort.type') as string;
		switch (sortType) {
			case 'name':
				collections[Symbol.iterator] = function* (): SetIterator<string> {
					yield* [...this.keys()].sort(
						(a, b) => {
							return a < b ? -1 : 1;
						}
					);
				}
				break;
			default:
				break;
		}

		this.#htmlFilterCollection?.replaceChildren();
		createElement('option', { value: '', innerText: '', parent: this.#htmlFilterCollection });
		for (const collection of collections) {
			createElement('option', { value: collection, innerText: collection, parent: this.#htmlFilterCollection });
		}
		this.#htmlFilterCollection!.value = OptionsManager.getItem('app.items.filter.collection') as string;
		this.#handleItemsScroll();
	}

	#setFilteredItems(excludedItems: number): void {
		display(this.#htmlExcludedItems, excludedItems > 0 && OptionsManager.getItem('app.items.filter.displayexcludedcount') as boolean);
		I18n.setValue(this.#htmlExcludedItems, 'count', excludedItems);
	}

	#setWorkshopFilter(workshop: boolean): void {
		Tf2LoadoutController.dispatchEvent('setitemfilter', { detail: { attribute: ItemFilterAttribute.Workshop, value: workshop } })
		if (workshop) {
			show(this.#htmlWorkshopInfo);
		} else {
			hide(this.#htmlWorkshopInfo);
		}
	}

	#handleItemsScroll(): void {
		const scrollTop = this.#htmlItemsContainer!.scrollTop;

		for (const [, , , item] of this.#htmlItems) {
			if (item.top + 200 > scrollTop && item.top < scrollTop + this.#htmlItemsContainer!.clientHeight) {
				this.#htmlItemsContainer!.append(item);
				item.hideDetail();
			} else {
				item.remove();
			}
		}
	}

	async #setSource(source: Tf2ItemSource): Promise<void> {
		this.#source = source;
		this.#htmlSortDirection!.state = OptionsManager.getItem('app.items.sort.direction.' + source) == 'ascending';

		const option = await OptionsManager.getOption('app.items.sort.field.' + source);
		this.#htmlSortField?.replaceChildren();
		const datalist = option?.datalist;
		if (datalist) {
			const i18n: Record<string, string> = {
				updated: "date_updated",
				created: "date_created",
			}

			for (const value of datalist) {
				if (typeof value !== 'string') {
					continue;
				}
				createElement('option', {
					parent: this.#htmlSortField,
					i18n: '#' + (i18n[value] ?? value),
					value,
				});
			}

			this.#htmlSortField!.value = String(OptionsManager.getItem('app.items.sort.field.' + source) as string);
		}
	}
}
