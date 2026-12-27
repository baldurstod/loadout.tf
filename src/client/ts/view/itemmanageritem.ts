import { Source1TextureManager, TextureManager } from 'harmony-3d';
import { OptionsManager } from 'harmony-browser-utils';
import { JSONObject } from 'harmony-types';
import { createElement, defineHarmonySwitch, HarmonySwitchChange, hide, HTMLHarmonySwitchElement, isVisible, show } from 'harmony-ui';
import { fileToImage } from 'harmony-utils';
import { STEAM_PROFILE_URL, STEAM_WORKSHOP_URL, Tf2CharacterManager, Tf2ItemTemplate, Tf2LoadoutController } from 'loadout';
import filterAllMotdPNG from '../../img/class_icon/filter_all_motd.png';
import filterDemoMotdPNG from '../../img/class_icon/filter_demo_motd.png';
import filterEngineerMotdPNG from '../../img/class_icon/filter_engineer_motd.png';
import filterHeavyMotdPNG from '../../img/class_icon/filter_heavy_motd.png';
import filterMedicMotdPNG from '../../img/class_icon/filter_medic_motd.png';
import filterPyroMotdPNG from '../../img/class_icon/filter_pyro_motd.png';
import filterScoutMotdPNG from '../../img/class_icon/filter_scout_motd.png';
import filterSniperMotdPNG from '../../img/class_icon/filter_sniper_motd.png';
import filterSoldierMotdPNG from '../../img/class_icon/filter_soldier_motd.png';
import filterSpyMotdPNG from '../../img/class_icon/filter_spy_motd.png';
import decalToolPNG from '../../img/items/decal_tool.png';
import festivizerPNG from '../../img/items/festivizer.png';
import mvmPowCritPNG from '../../img/items/mvm_pow_crit.png';
import paintcanPNG from '../../img/items/paintcan.png';
import paintkitBundle03PNG from '../../img/items/paintkit_bundle_03.png';
import viewmodeSpookyPNG from '../../img/items/viewmode_spooky.png';
import viewmodeUnusualVtfPNG from '../../img/items/viewmode_unusual.vtf.png';
import { inventoryPath } from '../constants';
import { Controller } from '../controller';

const SELECTED_CLASS = 'item-manager-item-selected';
const CLASS_ICONS: Record<string, string> = {
	demoman: filterDemoMotdPNG,
	engineer: filterEngineerMotdPNG,
	heavy: filterHeavyMotdPNG,
	medic: filterMedicMotdPNG,
	pyro: filterPyroMotdPNG,
	scout: filterScoutMotdPNG,
	sniper: filterSniperMotdPNG,
	soldier: filterSoldierMotdPNG,
	spy: filterSpyMotdPNG,
	all: filterAllMotdPNG,
}

export class ItemManagerItem/*TODO: rename class*/ extends HTMLElement {
	#item?: Tf2ItemTemplate;
	#visible = false;
	#initialized = false;
	#detailInitialized = false;
	#detail?: HTMLElement;
	#it: any/*TODO: imrpove type*/;
	#itemNameDiv?: HTMLElement;
	#itemIconDiv?: HTMLImageElement;
	#detailTimeout?: ReturnType<typeof setTimeout>;
	#hideDetailTimeout?: ReturnType<typeof setTimeout>;
	#htmlPinned?: HTMLHarmonySwitchElement;
	top = 0;
	left = 0;

	connectedCallback(): void {
		const callback: IntersectionObserverCallback = (entries, observer) => {
			entries.forEach(entry => {
				if (entry.isIntersecting) {
					(entry.target as ItemManagerItem).visible = true;
					observer.unobserve(entry.target);
				}
			});
		};
		new IntersectionObserver(callback, { threshold: 0.5 }).observe(this);
	}

	set item(item: any/*TODO: improve type*/) {
		this.#item = item;
		if (item) {
			this.#refresh();
		}
	}

	get item(): Tf2ItemTemplate | undefined {
		return this.#item;
	}

	set it(it: any/*TODO: improve type*/) {
		this.#it = it;
	}

	set visible(visible: boolean) {
		this.#visible = visible;
		if (visible) {
			this.#refresh();
		}
	}

	#refresh(): void {
		if (this.#item && this.#visible && !this.#initialized) {
			this.#createHTML();

			if (this.#item.isWorkshop()) {
				//const id = (typeof this.#item.id == 'string') ? this.#item.id.substring(1)/*Remove leading w */ : this.#item.id;//TODO: remove this
				this.#itemNameDiv!.innerHTML = '<a target=\'_blank\' href=\'' + STEAM_WORKSHOP_URL + this.#item.id + '\' >' + this.#item.name + '</a>';
				this.#itemNameDiv!.classList.add('workshop-item');
			} else if (this.#item.isSfmWorkshop()) {
				this.#itemNameDiv!.innerHTML = '<a target=\'_blank\' href=\'' + STEAM_WORKSHOP_URL + this.#item.id + '\' >' + this.#item.name + '</a>';
				this.#itemNameDiv!.classList.add('workshop-item');
			} else {
				this.#itemNameDiv!.innerHTML = this.#item.name;
			}

			const itemGrade = this.#item.getGrade();
			if (itemGrade) {
				this.classList.add('item-grade-' + itemGrade);
			}

			const imageInventory = this.#item.imageInventory;
			if (imageInventory) {
				if (imageInventory?.substring(0, 4) == 'http') {
					//this.#itemIconDiv!.style.backgroundImage = 'url(\'' + imageInventory + '\')';
					this.#itemIconDiv!.src = imageInventory;
				} else {
					//this.#itemIconDiv!.style.backgroundImage = 'url(\'' + inventoryPath + imageInventory.toLowerCase() + '.png\')';
					this.#itemIconDiv!.src = inventoryPath + imageInventory.toLowerCase() + '.png';
				}
			}
			this.#initialized = true;
		}
	}

	#showDetail(): void {
		if (OptionsManager.getItem('app.items.detail.display')) {
			clearTimeout(this.#detailTimeout);
			this.#detailTimeout = setTimeout(() => this.#showDetail2(), 500);
		}
	}

	#showDetail2(): void {
		if (this.#detail && isVisible(this.#detail)) {
			show(this.#detail);
		}
		if (this.#item && this.#visible && !this.#detailInitialized) {
			this.#detailInitialized = true;
			this.#detail = createElement('div', {
				class: 'detail',
				$mouseover: () => clearTimeout(this.#hideDetailTimeout),
			});
			this.append(this.#detail);
			this.#createDetail();
		}
		show(this.#detail);
		this.#detail!.style.left = '0px';
		//this.#detail.style.right = 'unset';
		const pinned = OptionsManager.getItem('app.items.pinned') as JSONObject;
		const index: number = (pinned[this.#item!.source] as number[] | undefined)?.indexOf(this.#item!.id) ?? -1;
		this.#htmlPinned!.state = (index != -1);

		if (this.parentElement) {
			const detailRect = this.#detail!.getBoundingClientRect();
			const parentRect = this.parentElement.getBoundingClientRect();

			if (detailRect.right > parentRect.right) {
				this.#detail!.style.left = `${parentRect.right - detailRect.right - 20}px`;
				//this.#detail.style.left = 'unset';
			}
		}
	}

	#createDetail(): void {
		defineHarmonySwitch();
		const item = this.#item;
		if (!item) {
			return;
		}
		this.#detail!.addEventListener('click', event => { event.stopPropagation(); });
		const linkName = item.realName || item.name;
		this.#detail!.innerText = '';

		const detailTitle = createElement('div', { class: 'detail-title' });
		detailTitle.innerHTML = linkName;
		this.#detail!.append(detailTitle);

		const itemCollection = item.getCollection();
		if (itemCollection) {
			createElement('div', {
				class: 'detail-collection',
				parent: this.#detail,
				innerText: itemCollection,
			});
		}

		if (item.isHalloweenRestricted()) {
			const detailHalloween = createElement('div', { class: 'detail-halloween capitalize', i18n: '#worn_halloween' });
			this.#detail!.append(detailHalloween);
		}

		const detailClasses = createElement('div', { class: 'detail-class' });

		const usedByClasses = item.getUsedByClasses();
		if (usedByClasses.size == 9) {
			const detailAllClasses = createElement('img', {
				src: filterAllMotdPNG,
				class: 'detail-class',
			});
			detailClasses.append(detailAllClasses);
		} else {
			for (const c of usedByClasses) {
				const detailClass = createElement('img', {
					src: CLASS_ICONS[c],
					class: 'detail-class',
				});
				detailClasses.append(detailClass);
			}
		}
		this.#detail!.append(detailClasses);

		const itemGrade = item.getGrade();
		if (itemGrade) {
			this.#detail!.append(createElement('div', { class: 'item-detail-grade capitalize', i18n: '#item_grade_' + itemGrade }));
		}

		if (item.equipRegions) {
			const equipRegionHtml = createElement('div', { class: 'item-detail-equip-region capitalize' });
			equipRegionHtml.innerHTML = item.equipRegions.join(', ');
			this.#detail!.append(equipRegionHtml);
		}

		const itemSlot = item.getItemSlot();
		if (itemSlot) {
			const itemSlotHtml = createElement('div', { class: 'item-detail-item-slot capitalize' });
			itemSlotHtml.innerText = itemSlot;
			this.#detail!.append(itemSlotHtml);
		}

		if (item.isWorkshop()) {
			const detailWorkshopLink = createElement('a', { class: 'detail-wiki-link capitalize', i18n: '#workshop' }) as HTMLAnchorElement;
			detailWorkshopLink.href = encodeURI(`${STEAM_WORKSHOP_URL}${item.id}`);
			detailWorkshopLink.target = '_blank';
			this.#detail!.append(detailWorkshopLink);

			const creator = item.getDefinition().creator as string | undefined;
			if (creator) {
				const detailCreatorLink = createElement('a', { class: 'detail-wiki-link capitalize', i18n: '#creator' }) as HTMLAnchorElement;
				detailCreatorLink.href = encodeURI(`${STEAM_PROFILE_URL}${creator}`);
				detailCreatorLink.target = '_blank';
				this.#detail!.append(detailCreatorLink);
			}

		} else {
			const detailWikiLink = createElement('a', { class: 'detail-wiki-link capitalize', i18n: '#official_wiki' }) as HTMLAnchorElement;
			detailWikiLink.href = encodeURI(`https://wiki.teamfortress.com/wiki/${linkName}`);
			detailWikiLink.target = '_blank';
			this.#detail!.append(detailWikiLink);

			const detailSteamLink = createElement('a', { class: 'detail-steammarket-link capitalize', i18n: '#steam_market' }) as HTMLAnchorElement;
			detailSteamLink.href = `https://steamcommunity.com/market/search?appid=440&q=${linkName}`;
			detailSteamLink.target = '_blank';
			this.#detail!.append(detailSteamLink);
		}



		if (item.weaponUsesStattrakModule) {
			const divStattrak = createElement('input', {
				class: 'capitalize',
				i18n: { placeholder: '#stat_clock', },
				$keydown: event => event.stopPropagation(),
			});
			this.#detail!.append(divStattrak);
			//divStattrak.itemName = item;
			divStattrak.addEventListener('input', event => {
				const i = Tf2CharacterManager.getCurrentCharacter()?.getItemById(item.source, item.id, item.style);
				if (i) {
					void i.setKillCount(Number((event.target as HTMLInputElement).value));
				}
				event.stopPropagation();
			});
		}


		this.#htmlPinned = createElement('harmony-switch', {
			class: 'pin-switch',
			'data-i18n': '#pin_item',
			//$change: (event: CustomEvent<HarmonySwitchChange>) => Controller.dispatchEvent(new CustomEvent('itempinned', { detail: { id: this.#item.id, pinned: event.detail.state } })),
			$change: event => {
				if (this.#item) {
					Tf2LoadoutController.dispatchEvent('itempinned', { detail: { item: this.#item, pinned: (event as CustomEvent<HarmonySwitchChange>).detail.state! } })
				}
			},
		});
		this.#detail!.append(this.#htmlPinned);
	}

	hideDetail(): void {
		clearTimeout(this.#detailTimeout);
		clearTimeout(this.#hideDetailTimeout);

		this.#hideDetailTimeout = setTimeout(() => this.#hideDetail(), 200);
	}

	#hideDetail(): void {
		if (this.#detail) {
			hide(this.#detail);
		}
	}

	#addWarpaintButton(): void {
		createElement('img', {
			class: 'warpaint-icon',
			parent: this,
			src: paintkitBundle03PNG,
			$click: (event: Event) => {
				Controller.dispatchEvent('warpaintclick', { detail: this.#item as Tf2ItemTemplate });
				event.stopPropagation();
			}
		});

		// unusual effect
		createElement('img', {
			class: 'unusual-icon',
			parent: this,
			src: viewmodeUnusualVtfPNG,
			$click: (event: Event) => {
				Controller.dispatchEvent('weaponeffectclick', { detail: this.#item as Tf2ItemTemplate });
				event.stopPropagation();
			}
		});
	}

	#createHTML(): void {
		this.setAttribute('title', this.#item!.name);
		this.addEventListener('mouseover', () => { this.#showDetail(); });
		this.addEventListener('mouseleave', () => { this.hideDetail(); });
		this.#itemIconDiv = createElement('img', { class: 'item-image', parent: this, });
		this.#itemNameDiv = createElement('div', { class: 'item-name', parent: this, });

		const itemTemplate = this.#item!;
		createElement('img', {
			class: `paint-icon ${itemTemplate.isPaintable() ? 'paintable' : 'non-paintable'}`,
			parent: this,
			src: paintcanPNG,
			$click: (event: Event) => {
				Controller.dispatchEvent('paintclick', { detail: this.#item as Tf2ItemTemplate });
				event.stopPropagation();
			},
		});

		if (itemTemplate.isWarPaintable()) {
			this.#addWarpaintButton();
		}

		if (itemTemplate.attachedModelsFestive) {
			createElement('img', {
				class: 'festivizer-icon',
				parent: this,
				src: festivizerPNG,
				i18n: {
					title: '#festivizer',
				},
				$click: (event: Event) => {
					const item = Tf2CharacterManager.getCurrentCharacter()?.getItemById(itemTemplate.source, itemTemplate.id, itemTemplate.style);
					if (item) {
						void item.toggleFestivizer();
					}
					event.stopPropagation();
				},
			});
		}

		if (itemTemplate.canCustomizeTexture()) {
			async function processCustomImageDrop(event: Event): Promise<void> {
				event.preventDefault();
				let files: FileList | null = null;
				if (event.target) {
					files = (event.target as HTMLInputElement).files;
				}

				if (!files) {
					return;
				}

				for (let i = 0, f; f = files[i]; i++) {
					if (!f.type.match('image.*')) {
						continue;
					}

					const image = await fileToImage(f);

					if (image) {
						const { name: textureName, texture: texture } = Source1TextureManager.addInternalTexture('tf2'/*TODO: get repository from item*/);
						await TextureManager.fillTextureWithImage(texture.getFrame(0)!, image);
						Tf2CharacterManager.setCustomTexture(itemTemplate.source, itemTemplate.id, itemTemplate.style, textureName);
					}
				}
			}

			createElement('div', {
				class: 'decal-icon',
				parent: this,
				childs: [
					createElement('img', {
						src: decalToolPNG,
					}),
					createElement('input', {
						type: 'file',
						accept: 'image/*',
						$change: (event: Event) => { void processCustomImageDrop(event) },
						$click: (event: Event) => event.stopPropagation(),
						$keydown: (event: Event) => event.stopPropagation(),
					}),
				],
			});
		}

		const itemSlot = itemTemplate.getItemSlot();
		if (
			(itemSlot == 'melee')
			|| (itemSlot == 'primary')
			|| (itemSlot == 'secondary')
		) {
			createElement('img', {
				class: 'crit-icon',
				parent: this,
				src: mvmPowCritPNG,
				$click: (event: Event) => {
					const item = Tf2CharacterManager.getCurrentCharacter()?.getItemById(itemTemplate.source, itemTemplate.id, itemTemplate.style);
					if (item) {
						item.critBoost();
					}
					event.stopPropagation();
				},
			});
		}

		//const itemSlot = itemTemplate.item_slot;
		if (itemSlot && (itemSlot.indexOf('melee') != -1 || itemSlot.indexOf('pda') != -1 || itemSlot.indexOf('pda2') != -1 || itemSlot.indexOf('primary') != -1 || itemSlot.indexOf('secondary') != -1)) {
			createElement('img', {
				class: 'sheen-icon',
				parent: this,
				src: paintcanPNG,
				$click: (event: Event) => {
					Controller.dispatchEvent('sheenclick', { detail: this.#item as Tf2ItemTemplate });
					event.stopPropagation();
				},
			});
		}

		if (itemTemplate.isHalloweenRestricted()) {
			const div2 = createElement('img', {
				class: 'spooky-icon',
				src: viewmodeSpookyPNG,
			});
			this.append(div2);
		}
	}

	set selected(selected: boolean) {
		if (selected) {
			this.classList.add(SELECTED_CLASS);
		} else {
			this.classList.remove(SELECTED_CLASS);
		}
	}

	setConflicting(conflicting: boolean): void {
		if (conflicting) {
			this.classList.add('conflicting');
		} else {
			this.classList.remove('conflicting');
		}
	}

	setInterfering(interfering: boolean): void {
		if (interfering) {
			this.classList.add('interfering');
		} else {
			this.classList.remove('interfering');
		}

	}
}
customElements.define('item-manager-item', ItemManagerItem);
