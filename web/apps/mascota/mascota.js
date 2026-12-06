// ================= SISTEMA DE MASCOTA VIRTUAL AVANZADO (ARCADE + 56 OBJETOS + CAMAS + SALUD) =================
(function initVirtualPetSystem() {
  const PET_STORAGE_PREFIX = "dpPhone.virtualPetV2.";

  // 56 ARTÍCULOS EN TIENDA (14 Comidas + 10 Bebidas + 8 Salud/Revivir + 10 Camas + 14 Aspectos)
  const PET_SHOP_ITEMS = [
    // --- COMIDA (14) ---
    {
      id: "food_apple",
      cat: "food",
      name: "Manzana Fresca (+1)",
      desc: "+1 ración de comida básica.",
      cost: 8,
      icon: "apple",
      addFood: 1,
    },
    {
      id: "food_pack3",
      cat: "food",
      name: "Pack Manzana (+3)",
      desc: "+3 raciones de comida.",
      cost: 20,
      icon: "apple",
      addFood: 3,
    },
    {
      id: "food_burger",
      cat: "food",
      name: "Burger Shot (+2)",
      desc: "+2 raciones calóricas.",
      cost: 16,
      icon: "tools-kitchen-2",
      addFood: 2,
    },
    {
      id: "food_taco",
      cat: "food",
      name: "Taco Attack (+2)",
      desc: "+2 raciones picantes.",
      cost: 15,
      icon: "tools-kitchen-2",
      addFood: 2,
    },
    {
      id: "food_pizza",
      cat: "food",
      name: "Pizza Familiar (+4)",
      desc: "+4 raciones para llenar barriga.",
      cost: 28,
      icon: "tools-kitchen-2",
      addFood: 4,
    },
    {
      id: "food_sushi",
      cat: "food",
      name: "Bandeja Sushi (+3)",
      desc: "+3 raciones ligeras.",
      cost: 24,
      icon: "fish",
      addFood: 3,
    },
    {
      id: "food_steak",
      cat: "food",
      name: "Chuletón Vinewood (+4)",
      desc: "+4 raciones premium.",
      cost: 34,
      icon: "tools-kitchen-2",
      addFood: 4,
    },
    {
      id: "food_donut",
      cat: "food",
      name: "Caja Donuts (+3)",
      desc: "+3 raciones dulces.",
      cost: 22,
      icon: "sparkles",
      addFood: 3,
    },
    {
      id: "food_salad",
      cat: "food",
      name: "Ensalada César (+2)",
      desc: "+2 raciones saludables.",
      cost: 14,
      icon: "apple",
      addFood: 2,
    },
    {
      id: "food_hotdog",
      cat: "food",
      name: "Perrito Caliente (+2)",
      desc: "+2 raciones rápidas.",
      cost: 14,
      icon: "tools-kitchen-2",
      addFood: 2,
    },
    {
      id: "food_ramen",
      cat: "food",
      name: "Cuenco Ramen (+3)",
      desc: "+3 raciones calientes.",
      cost: 25,
      icon: "tools-kitchen-2",
      addFood: 3,
    },
    {
      id: "food_croissant",
      cat: "food",
      name: "Croissant Artesano (+1)",
      desc: "+1 ración de desayuno.",
      cost: 9,
      icon: "apple",
      addFood: 1,
    },
    {
      id: "food_feast",
      cat: "food",
      name: "Banquete Real (+8)",
      desc: "+8 raciones de comida.",
      cost: 52,
      icon: "tools-kitchen-2",
      addFood: 8,
    },
    {
      id: "food_mega",
      cat: "food",
      name: "Despensa XXL (+15)",
      desc: "+15 raciones de reserva.",
      cost: 90,
      icon: "shopping-bag",
      addFood: 15,
    },

    // --- BEBIDAS (10) ---
    {
      id: "drink_water",
      cat: "drink",
      name: "Botella de Agua (+2)",
      desc: "+2 cargas de hidratación.",
      cost: 10,
      icon: "droplet",
      addWater: 2,
    },
    {
      id: "drink_pack5",
      cat: "drink",
      name: "Pack Agua Pura (+5)",
      desc: "+5 cargas de hidratación.",
      cost: 22,
      icon: "droplet",
      addWater: 5,
    },
    {
      id: "drink_ecola",
      cat: "drink",
      name: "Refresco eCola (+3)",
      desc: "+3 hidratación y +5% ánimo.",
      cost: 18,
      icon: "droplet",
      addWater: 3,
      funBoost: 5,
    },
    {
      id: "drink_sprunk",
      cat: "drink",
      name: "Lata Sprunk (+3)",
      desc: "+3 hidratación y +5% ánimo.",
      cost: 18,
      icon: "droplet",
      addWater: 3,
      funBoost: 5,
    },
    {
      id: "drink_juice",
      cat: "drink",
      name: "Zumo Natural (+3)",
      desc: "+3 hidratación y +5% vida.",
      cost: 20,
      icon: "apple",
      addWater: 3,
      healthBoost: 5,
    },
    {
      id: "drink_iso",
      cat: "drink",
      name: "Bebida Isotónica (+4)",
      desc: "+4 hidratación deportiva.",
      cost: 24,
      icon: "droplet",
      addWater: 4,
    },
    {
      id: "drink_milk",
      cat: "drink",
      name: "Batido Proteico (+3)",
      desc: "+3 hidratación nutritiva.",
      cost: 22,
      icon: "droplet",
      addWater: 3,
    },
    {
      id: "drink_tea",
      cat: "drink",
      name: "Té Helado (+3)",
      desc: "+3 hidratación refrescante.",
      cost: 17,
      icon: "droplet",
      addWater: 3,
    },
    {
      id: "drink_gallon",
      cat: "drink",
      name: "Garrafa 10L (+10)",
      desc: "+10 cargas de agua.",
      cost: 40,
      icon: "droplet",
      addWater: 10,
    },
    {
      id: "drink_tank",
      cat: "drink",
      name: "Depósito Agua (+20)",
      desc: "+20 cargas de agua.",
      cost: 72,
      icon: "droplet",
      addWater: 20,
    },

    // --- SALUD, ENERGÍA Y REVIVIR (8) ---
    {
      id: "med_bandage",
      cat: "med",
      name: "Venda Rápida (+1 Botiquín)",
      desc: "+1 carga de curación (+25% vida).",
      cost: 18,
      icon: "heart",
      addMed: 1,
    },
    {
      id: "med_kit3",
      cat: "med",
      name: "Pack Botiquines (+3)",
      desc: "+3 cargas de curación.",
      cost: 45,
      icon: "medical-cross",
      addMed: 3,
    },
    {
      id: "med_vitamins",
      cat: "med",
      name: "Complejo Vitamínico",
      desc: "Sube +25% vida y +15% comida/agua ahora.",
      cost: 30,
      icon: "sparkles",
      instantHeal: 25,
      instantFeed: 15,
    },
    {
      id: "med_elixir",
      cat: "med",
      name: "Elixir Vital Total",
      desc: "Restaura Vida, Comida y Agua al 100%.",
      cost: 65,
      icon: "heart-filled",
      fullRestore: true,
    },
    {
      id: "med_espresso",
      cat: "med",
      name: "Café Doble Bean Machine",
      desc: "Recupera +25% energía al instante.",
      cost: 24,
      icon: "bolt",
      instantEnergy: 25,
    },
    {
      id: "med_adrenaline",
      cat: "med",
      name: "Shot Adrenalina",
      desc: "Recupera +55% energía y +15% vida.",
      cost: 48,
      icon: "bolt",
      instantEnergy: 55,
      instantHeal: 15,
    },
    {
      id: "med_defib",
      cat: "med",
      name: "Desfibrilador Portátil (+1)",
      desc: "Permite revivir a tu mascota si cae KO.",
      cost: 75,
      icon: "heartbeat",
      addRevive: 1,
    },
    {
      id: "med_phoenix",
      cat: "med",
      name: "Kit Fénix (+2 Desfib.)",
      desc: "+2 cargas para revivir al 100% de vida.",
      cost: 135,
      icon: "flame",
      addRevive: 2,
    },

    // --- CAMAS DE DESCANSO: REDUCEN TIEMPO PARA REGENERAR ENERGÍA AL 100% (10) ---
    {
      id: "bed_basic",
      cat: "bed",
      name: "Colchoneta Básica",
      desc: "Regeneración estándar al dormir (1.0x).",
      cost: 0,
      icon: "bed",
      bedId: "basic",
      speed: 1.0,
    },
    {
      id: "bed_foam",
      cat: "bed",
      name: "Cojín Espuma",
      desc: "Regenera energía un 25% más rápido (1.25x).",
      cost: 35,
      icon: "bed",
      bedId: "foam",
      speed: 1.25,
    },
    {
      id: "bed_wood",
      cat: "bed",
      name: "Cama de Madera",
      desc: "Regenera energía un 50% más rápido (1.5x).",
      cost: 65,
      icon: "bed",
      bedId: "wood",
      speed: 1.5,
    },
    {
      id: "bed_plush",
      cat: "bed",
      name: "Cama Acolchada",
      desc: "Regenera energía un 80% más rápido (1.8x).",
      cost: 100,
      icon: "bed",
      bedId: "plush",
      speed: 1.8,
    },
    {
      id: "bed_ortho",
      cat: "bed",
      name: "Colchón Ortopédico",
      desc: "Duplica la velocidad al dormir (2.1x).",
      cost: 145,
      icon: "bed",
      bedId: "ortho",
      speed: 2.1,
    },
    {
      id: "bed_nordic",
      cat: "bed",
      name: "Cama Nórdica",
      desc: "Descanso profundo (2.4x velocidad).",
      cost: 195,
      icon: "bed",
      bedId: "nordic",
      speed: 2.4,
    },
    {
      id: "bed_velvet",
      cat: "bed",
      name: "Diván Terciopelo",
      desc: "Descanso de lujo (2.8x velocidad).",
      cost: 260,
      icon: "bed",
      bedId: "velvet",
      speed: 2.8,
    },
    {
      id: "bed_capsule",
      cat: "bed",
      name: "Cápsula Sueño",
      desc: "Recuperación acelerada (3.2x velocidad).",
      cost: 340,
      icon: "bed",
      bedId: "capsule",
      speed: 3.2,
    },
    {
      id: "bed_royal",
      cat: "bed",
      name: "Trono de Sueño",
      desc: "Recuperación ultra rápida (3.6x velocidad).",
      cost: 430,
      icon: "bed",
      bedId: "royal",
      speed: 3.6,
    },
    {
      id: "bed_quantum",
      cat: "bed",
      name: "Cama Criogénica",
      desc: "Regeneración máxima al dormir (4.0x).",
      cost: 550,
      icon: "bolt",
      bedId: "quantum",
      speed: 4.0,
    },

    // --- ASPECTOS Y ACCESORIOS (14) ---
    {
      id: "skin_classic",
      cat: "skin",
      name: "Clásico iFruit",
      desc: "Aspecto original monocromo.",
      cost: 0,
      icon: "sparkles",
      skinId: "classic",
    },
    {
      id: "skin_cat",
      cat: "skin",
      name: "Orejas Felinas",
      desc: "Orejas puntiagudas con bigotes.",
      cost: 30,
      icon: "sparkles",
      skinId: "cat",
    },
    {
      id: "skin_bunny",
      cat: "skin",
      name: "Conejo Urbano",
      desc: "Orejas largas estilo arcade.",
      cost: 40,
      icon: "sparkles",
      skinId: "bunny",
    },
    {
      id: "skin_visor",
      cat: "skin",
      name: "Gafas Cyber",
      desc: "Visor táctico oscuro.",
      cost: 55,
      icon: "eye",
      skinId: "visor",
    },
    {
      id: "skin_shades",
      cat: "skin",
      name: "Gafas de Sol",
      desc: "Estilo Vinewood clásico.",
      cost: 65,
      icon: "sun",
      skinId: "shades",
    },
    {
      id: "skin_cap",
      cat: "skin",
      name: "Gorra Callejera",
      desc: "Visera plana de Los Santos.",
      cost: 75,
      icon: "sparkles",
      skinId: "cap",
    },
    {
      id: "skin_headphones",
      cat: "skin",
      name: "Cascos Studio",
      desc: "Auriculares de productor.",
      cost: 90,
      icon: "music",
      skinId: "headphones",
    },
    {
      id: "skin_ninja",
      cat: "skin",
      name: "Cinta Ninja",
      desc: "Cinta frontal de sigilo.",
      cost: 110,
      icon: "flame",
      skinId: "ninja",
    },
    {
      id: "skin_pirate",
      cat: "skin",
      name: "Parche Pirata",
      desc: "Parche ocular corsario.",
      cost: 125,
      icon: "skull",
      skinId: "pirate",
    },
    {
      id: "skin_halo",
      cat: "skin",
      name: "Aureola Astral",
      desc: "Anillo luminoso flotante.",
      cost: 150,
      icon: "sparkles",
      skinId: "halo",
    },
    {
      id: "skin_horns",
      cat: "skin",
      name: "Cuernos Diablillo",
      desc: "Cuernos pixelados traviesos.",
      cost: 165,
      icon: "flame",
      skinId: "horns",
    },
    {
      id: "skin_robot",
      cat: "skin",
      name: "Antena Bot",
      desc: "Carcasa metálica con antena.",
      cost: 190,
      icon: "cpu",
      skinId: "robot",
    },
    {
      id: "skin_king",
      cat: "skin",
      name: "Corona Real",
      desc: "Corona de campeón supremo.",
      cost: 240,
      icon: "trophy",
      skinId: "crown",
    },
    {
      id: "skin_samurai",
      cat: "skin",
      name: "Casco Shogun",
      desc: "Yelmo ceremonial monocromo.",
      cost: 300,
      icon: "shield",
      skinId: "samurai",
    },
  ];

  const defaultPetState = () => ({
    name: "ANTOÑITO",
    health: 100,
    energy: 85,
    hunger: 80,
    water: 80,
    fun: 85,
    coins: 60,
    foodStock: 3,
    waterStock: 3,
    medStock: 1,
    reviveStock: 0,
    xp: 0,
    level: 1,
    arcadeLevel: 1,
    sleeping: false,
    dead: false,
    away: false,
    alwaysInHeader: true,
    hungerAlerts: true,
    skin: "classic",
    unlockedSkins: ["classic"],
    bed: "basic",
    unlockedBeds: ["basic"],
    lastAlertAt: 0,
  });

  let petState = defaultPetState();
  let activePetSideTab = "game";
  let headerShopCat = "all";
  let settingsShopCat = "all";

  // Estado del Minijuego Arcade (Coin Dash)
  const mg = {
    running: false,
    rafId: null,
    playerX: 130,
    targetX: 130,
    keys: { left: false, right: false },
    items: [], // { x, y, vy, type: 'coin' | 'bomb' | 'heart' }
    caughtInLevel: 0,
    goalForLevel: 6,
    lives: 3,
    spawnTimer: 0,
    lastFrame: 0,
    drainTick: 0,
  };

  function getPetStorageKey() {
    const imei = window.PhoneData?.imei ? String(window.PhoneData.imei) : "default";
    return `${PET_STORAGE_PREFIX}${imei}`;
  }

  function getEquippedBed() {
    return (
      PET_SHOP_ITEMS.find((i) => i.cat === "bed" && i.bedId === petState.bed) ||
      PET_SHOP_ITEMS.find((i) => i.id === "bed_basic")
    );
  }

  function loadPetState() {
    try {
      const raw = localStorage.getItem(getPetStorageKey());
      if (raw) {
        petState = { ...defaultPetState(), ...JSON.parse(raw) };
      } else {
        petState = defaultPetState();
      }
    } catch {
      petState = defaultPetState();
    }
    if (!Array.isArray(petState.unlockedSkins)) petState.unlockedSkins = ["classic"];
    if (!Array.isArray(petState.unlockedBeds)) petState.unlockedBeds = ["basic"];
    if (petState.health <= 0) {
      petState.health = 0;
      petState.dead = true;
      petState.sleeping = false;
    }
  }

  function savePetState() {
    try {
      localStorage.setItem(getPetStorageKey(), JSON.stringify(petState));
    } catch {}
    if (window.PhoneData?.imei) {
      if (!window.PhoneData.hardware) window.PhoneData.hardware = {};
      if (!window.PhoneData.hardware.settings) window.PhoneData.hardware.settings = {};
      window.PhoneData.hardware.settings.virtualPet = petState;
    }
  }

  function clampStat(v) {
    return Math.max(0, Math.min(100, Math.round(v)));
  }

  function addPetXp(amount) {
    if (petState.dead) return;
    petState.xp = (petState.xp || 0) + amount;
    const needed = (petState.level || 1) * 100;
    if (petState.xp >= needed) {
      petState.xp -= needed;
      petState.level = (petState.level || 1) + 1;
      petState.coins += 20;
      showNotification({
        appName: "Mascota",
        icon: "sparkles",
        title: `¡${petState.name} subió a Nivel ${petState.level}!`,
        message: "Bonificación de +20 monedas por subir de nivel.",
        duration: 3800,
      });
    }
  }

  function damagePet(amount, reasonMsg) {
    if (petState.dead) return;
    petState.health = clampStat(petState.health - amount);
    if (petState.health <= 0) {
      petState.health = 0;
      petState.dead = true;
      petState.sleeping = false;
      stopArcadeGame(
        "¡Tu mascota ha caído KO!",
        "Cómprale un Desfibrilador en la tienda o adóptala de nuevo.",
      );
      showNotification({
        appName: "Mascota",
        icon: "skull",
        title: `¡${petState.name} ha caído KO!`,
        message: reasonMsg || "Necesita un Desfibrilador de la tienda para revivir.",
        duration: 5000,
      });
    }
  }

  function buildPetSvg(skin, sleeping, dead) {
    const eyes = dead
      ? `<path d="M13.5 16.5 L17.5 20.5 M17.5 16.5 L13.5 20.5" stroke="#101012" stroke-width="1.6"/>
         <path d="M22.5 16.5 L26.5 20.5 M26.5 16.5 L22.5 20.5" stroke="#101012" stroke-width="1.6"/>`
      : sleeping
        ? `<rect x="13" y="18.5" width="5" height="1.8" fill="#101012"/><rect x="22" y="18.5" width="5" height="1.8" fill="#101012"/>`
        : `<rect x="14" y="16" width="3.5" height="4" fill="#101012"/><rect x="22.5" y="16" width="3.5" height="4" fill="#101012"/>`;

    let ears = `
      <rect x="11" y="4" width="5" height="8" fill="#d4d4d8"/>
      <rect x="12.5" y="5.5" width="2" height="5" fill="#71717a"/>
      <rect x="24" y="4" width="5" height="8" fill="#d4d4d8"/>
      <rect x="25.5" y="5.5" width="2" height="5" fill="#71717a"/>
    `;
    if (skin === "bunny") {
      ears = `
        <rect x="12" y="1" width="4" height="11" fill="#e4e4e7"/>
        <rect x="24" y="1" width="4" height="11" fill="#e4e4e7"/>
      `;
    } else if (skin === "cat") {
      ears = `
        <polygon points="10,11 13,4 17,11" fill="#e4e4e7"/>
        <polygon points="23,11 27,4 30,11" fill="#e4e4e7"/>
      `;
    }

    let accessory = "";
    if (skin === "visor") {
      accessory = `<rect x="11" y="15" width="18" height="5.5" rx="1" fill="#101012" stroke="#ffffff" stroke-width="1.2"/><line x1="20" y1="15" x2="20" y2="20.5" stroke="#ffffff" stroke-width="1"/>`;
    } else if (skin === "shades") {
      accessory = `<rect x="11.5" y="15.5" width="7.5" height="4.5" fill="#101012"/><rect x="21" y="15.5" width="7.5" height="4.5" fill="#101012"/><rect x="19" y="16.5" width="2" height="1.5" fill="#101012"/>`;
    } else if (skin === "crown") {
      accessory = `<polygon points="12,10 15,4 20,8 25,4 28,10" fill="#ffffff" stroke="#101012" stroke-width="1"/>`;
    } else if (skin === "cap") {
      accessory = `<rect x="10" y="8" width="20" height="4" fill="#27272a"/><rect x="18" y="10.5" width="14" height="2" fill="#ffffff"/>`;
    } else if (skin === "headphones") {
      accessory = `<rect x="6.5" y="14" width="3" height="8" rx="1" fill="#ffffff"/><rect x="30.5" y="14" width="3" height="8" rx="1" fill="#ffffff"/><path d="M8 14 Q20 4 32 14" fill="none" stroke="#ffffff" stroke-width="2"/>`;
    } else if (skin === "ninja") {
      accessory = `<rect x="9" y="12" width="22" height="3" fill="#18181b"/><line x1="31" y1="13" x2="36" y2="16" stroke="#ffffff" stroke-width="1.5"/>`;
    } else if (skin === "pirate") {
      accessory = `<rect x="12.5" y="15" width="6" height="5" fill="#101012"/><line x1="10" y1="13" x2="29" y2="18" stroke="#101012" stroke-width="1.4"/>`;
    } else if (skin === "halo") {
      accessory = `<ellipse cx="20" cy="4.5" rx="7" ry="2" fill="none" stroke="#ffffff" stroke-width="1.5"/>`;
    } else if (skin === "horns") {
      accessory = `<polygon points="10,10 8,3 14,9" fill="#ffffff"/><polygon points="30,10 32,3 26,9" fill="#ffffff"/>`;
    } else if (skin === "robot") {
      accessory = `<line x1="20" y1="10" x2="20" y2="3" stroke="#ffffff" stroke-width="1.8"/><circle cx="20" cy="2.5" r="2" fill="#ffffff"/>`;
    } else if (skin === "samurai") {
      accessory = `<path d="M8 11 L20 5 L32 11 Z" fill="#27272a" stroke="#ffffff" stroke-width="1"/><polygon points="20,2 18,7 22,7" fill="#ffffff"/>`;
    }

    return `
      <svg viewBox="0 0 40 40" width="100%" height="100%" shape-rendering="crispEdges">
        ${ears}
        <rect x="9" y="10" width="22" height="22" rx="3" fill="${dead ? "#71717a" : "#e4e4e7"}"/>
        <rect x="13" y="21" width="14" height="8" rx="1.5" fill="#a1a1aa"/>
        <rect x="16" y="24.5" width="8" height="2" fill="#101012"/>
        ${eyes}
        ${accessory}
      </svg>
    `;
  }

  function getPetStatusText() {
    if (petState.dead) return "KO · Necesita Desfibrilador";
    if (petState.away) return "Descansando fuera del panel";
    if (petState.sleeping) {
      const bed = getEquippedBed();
      return `Durmiendo en ${bed.name} (${bed.speed}x)`;
    }
    if (petState.health < 35) return "Herido · Necesita curación o comida";
    if (petState.energy < 15) return "Sin energía · No puede jugar";
    if (petState.hunger < 30 || petState.water < 30) return "Tiene hambre o sed";
    if (petState.hunger >= 85 && petState.water >= 85 && petState.health < 100) {
      return "Bien alimentado · Regenerando vida";
    }
    return "Activo y listo para jugar";
  }

  function renderShopItemButton(item) {
    if (item.cat === "skin") {
      const owned = petState.unlockedSkins.includes(item.skinId);
      const equipped = petState.skin === item.skinId;
      return {
        label: equipped ? "Equipado" : owned ? "Equipar" : `${item.cost} 🪙`,
        equipped,
      };
    }
    if (item.cat === "bed") {
      const owned = petState.unlockedBeds.includes(item.bedId);
      const equipped = petState.bed === item.bedId;
      return {
        label: equipped ? "En uso" : owned ? "Usar cama" : `${item.cost} 🪙`,
        equipped,
      };
    }
    return {
      label: `${item.cost} 🪙`,
      equipped: false,
    };
  }

  function renderPetShopLists() {
    const headerShop = document.getElementById("nc-pet-shop-list");
    const settingsShop = document.getElementById("pet-set-shop-grid");

    if (headerShop) {
      const filtered =
        headerShopCat === "all"
          ? PET_SHOP_ITEMS
          : PET_SHOP_ITEMS.filter((i) => i.cat === headerShopCat);

      headerShop.innerHTML = filtered
        .map((item) => {
          const btn = renderShopItemButton(item);
          return `
            <div class="nc-pet-shop-row">
              <div class="nc-pet-shop-info">
                <strong>${esc(item.name)}</strong>
                <span>${esc(item.desc)}</span>
              </div>
              <button type="button" class="nc-pet-buy-btn ${btn.equipped ? "is-equipped" : ""}" data-pet-buy="${esc(item.id)}">
                ${btn.label}
              </button>
            </div>
          `;
        })
        .join("");
    }

    if (settingsShop) {
      const filteredSet =
        settingsShopCat === "all"
          ? PET_SHOP_ITEMS
          : PET_SHOP_ITEMS.filter((i) => i.cat === settingsShopCat);

      const catLabels = {
        food: "COMIDA",
        drink: "BEBIDA",
        med: "SALUD",
        bed: "CAMA",
        skin: "ASPECTO",
      };

      settingsShop.innerHTML = filteredSet
        .map((item) => {
          const btn = renderShopItemButton(item);
          return `
            <div class="pet-set-shop-card">
              <div class="pet-set-shop-card-top">
                <span class="sound-v2-box-icon sm" data-iconify="${esc(item.icon)}"></span>
                <span class="display-form-badge">${catLabels[item.cat] || "ÍTEM"}</span>
              </div>
              <strong>${esc(item.name)}</strong>
              <span>${esc(item.desc)}</span>
              <button type="button" class="sec-v22-action-btn ${btn.equipped ? "is-equipped" : ""}" data-pet-buy="${esc(item.id)}">
                <span>${btn.equipped ? btn.label.toUpperCase() : `COMPRAR · ${btn.label}`}</span>
              </button>
            </div>
          `;
        })
        .join("");

      if (window.iconifySvg) {
        settingsShop.querySelectorAll("[data-iconify]").forEach((el) => {
          el.innerHTML = window.iconifySvg(el.dataset.iconify, "iconify-svg");
        });
      }
    }
  }

  function renderPetUI() {
    const card = document.getElementById("nc-pet-card");
    const awayBanner = document.getElementById("nc-pet-away-banner");
    if (card) card.hidden = Boolean(petState.away);
    if (awayBanner) awayBanner.hidden = !petState.away;

    const awayTitle = document.getElementById("nc-pet-away-title");
    if (awayTitle) awayTitle.textContent = `${petState.name} está descansando fuera del panel`;
    const callBackBtn = document.getElementById("nc-pet-call-back-btn");
    if (callBackBtn) {
      const span = callBackBtn.querySelector("span:last-child");
      if (span) span.textContent = `Llamar a ${petState.name}`;
    }

    const avatarBox = document.getElementById("nc-pet-avatar-box");
    if (avatarBox) {
      avatarBox.classList.toggle("is-sleeping", Boolean(petState.sleeping));
      avatarBox.classList.toggle("is-dead", Boolean(petState.dead));
    }

    const spriteEl = document.getElementById("nc-pet-sprite");
    if (spriteEl)
      spriteEl.innerHTML = buildPetSvg(petState.skin, petState.sleeping, petState.dead);
    const zzzEl = document.getElementById("nc-pet-zzz");
    if (zzzEl) zzzEl.hidden = !petState.sleeping || petState.dead;
    const deadTag = document.getElementById("nc-pet-dead-tag");
    if (deadTag) deadTag.hidden = !petState.dead;

    const bed = getEquippedBed();
    const bedLbl = document.getElementById("nc-pet-bed-label");
    if (bedLbl) bedLbl.textContent = `${bed.name} (${bed.speed}x)`;

    const nameEl = document.getElementById("nc-pet-name");
    if (nameEl) nameEl.textContent = petState.name;
    const moodEl = document.getElementById("nc-pet-mood-tag");
    if (moodEl) moodEl.textContent = getPetStatusText();
    const lvlEl = document.getElementById("nc-pet-level-badge");
    if (lvlEl) lvlEl.textContent = `NV. ${petState.level || 1}`;
    const coinsEl = document.getElementById("nc-pet-coins");
    if (coinsEl) coinsEl.textContent = String(petState.coins);

    const foodCountEl = document.getElementById("nc-pet-food-count");
    if (foodCountEl) foodCountEl.textContent = String(petState.foodStock);
    const waterCountEl = document.getElementById("nc-pet-water-count");
    if (waterCountEl) waterCountEl.textContent = String(petState.waterStock);
    const medCountEl = document.getElementById("nc-pet-med-count");
    if (medCountEl) {
      medCountEl.textContent = petState.dead
        ? String(petState.reviveStock)
        : String(petState.medStock);
    }
    const careLbl = document.getElementById("nc-pet-care-label");
    if (careLbl) careLbl.textContent = petState.dead ? "Revivir" : "Curar";

    const playBtn = document.getElementById("nc-pet-play-btn");
    if (playBtn) {
      playBtn.disabled = petState.dead || petState.energy < 12;
      playBtn.title = petState.dead
        ? "Tu mascota está KO"
        : petState.energy < 12
          ? "Sin energía suficiente (mínimo 12%). ¡Ponla a dormir!"
          : "Jugar partida arcade";
    }

    const sleepLabel = document.getElementById("nc-pet-sleep-label");
    if (sleepLabel) sleepLabel.textContent = petState.sleeping ? "Despertar" : "Dormir";
    const sleepBtn = document.getElementById("nc-pet-sleep-btn");
    if (sleepBtn) {
      sleepBtn.disabled = petState.dead;
      sleepBtn.classList.toggle("is-active-sleep", Boolean(petState.sleeping));
    }

    const stats = ["health", "energy", "hunger", "water", "fun"];
    stats.forEach((key) => {
      const val = clampStat(petState[key]);
      const bar = document.getElementById(`nc-pet-bar-${key}`);
      const txt = document.getElementById(`nc-pet-val-${key}`);
      if (bar) bar.style.width = `${val}%`;
      if (txt) txt.textContent = `${val}%`;
    });

    const mgBox = document.getElementById("nc-pet-minigame-box");
    const shopBox = document.getElementById("nc-pet-shop-box");
    if (mgBox) mgBox.hidden = activePetSideTab !== "game";
    if (shopBox) shopBox.hidden = activePetSideTab !== "shop";

    document.querySelectorAll("[data-pet-side]").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.petSide === activePetSideTab);
    });

    updateArcadeHud();
    renderPetShopLists();
    window.syncPetSettingsTab?.();
  }

  window.syncPetSettingsTab = function () {
    const view = document.getElementById("pet-settings-view");
    if (!view) return;

    const titleEl = document.getElementById("pet-set-header-title");
    if (titleEl) titleEl.textContent = `Mascota Virtual · ${petState.name}`;
    const badgeEl = document.getElementById("pet-set-status-badge");
    if (badgeEl) {
      badgeEl.textContent = petState.dead
        ? "ESTADO KO"
        : petState.away
          ? "DESCANSANDO"
          : "ACTIVO EN PANEL";
    }

    const avatarFrame = document.getElementById("pet-set-avatar-frame");
    if (avatarFrame)
      avatarFrame.innerHTML = buildPetSvg(petState.skin, petState.sleeping, petState.dead);

    const setTxt = (id, v) => {
      const el = document.getElementById(id);
      if (el) el.textContent = v;
    };
    setTxt("pet-set-level", String(petState.level || 1));
    setTxt("pet-set-arcade-lvl", String(petState.arcadeLevel || 1));
    setTxt("pet-set-hero-name", petState.name);
    setTxt("pet-set-hero-mood", `Estado actual: ${getPetStatusText()}`);
    setTxt("pet-set-m-health", `${clampStat(petState.health)}%`);
    setTxt("pet-set-m-energy", `${clampStat(petState.energy)}%`);
    setTxt("pet-set-m-hunger", `${clampStat(petState.hunger)}%`);
    setTxt("pet-set-m-water", `${clampStat(petState.water)}%`);
    setTxt("pet-set-m-fun", `${clampStat(petState.fun)}%`);
    setTxt("pet-set-coins-val", String(petState.coins));

    const bed = getEquippedBed();
    setTxt("pet-set-bed-info", `${bed.name} (${bed.speed}x)`);
    setTxt(
      "pet-set-inv-strip",
      `Comida: ${petState.foodStock} · Agua: ${petState.waterStock} · Botiquines: ${petState.medStock} · Desfibriladores: ${petState.reviveStock}`,
    );

    const alwaysCb = document.getElementById("pet-toggle-always-active");
    if (alwaysCb) alwaysCb.checked = petState.alwaysInHeader !== false;
    const alertsCb = document.getElementById("pet-toggle-hunger-alerts");
    if (alertsCb) alertsCb.checked = petState.hungerAlerts !== false;

    const nameInput = document.getElementById("pet-input-name");
    if (nameInput && document.activeElement !== nameInput) {
      nameInput.value = petState.name;
    }

    const awayBtnLbl = document.getElementById("pet-btn-toggle-away-label");
    if (awayBtnLbl) {
      awayBtnLbl.textContent = petState.away
        ? `Llamar a ${petState.name} al panel`
        : `Mandar a ${petState.name} a descansar`;
    }

    renderPetShopLists();
  };

  // ================= MINIJUEGO ARCADE ESTILO (COIN DASH) =================
  function updateArcadeHud() {
    const lvlEl = document.getElementById("nc-pet-mg-lvl");
    const goalEl = document.getElementById("nc-pet-mg-goal");
    const livesEl = document.getElementById("nc-pet-mg-lives");
    const phase = petState.arcadeLevel || 1;
    const goal = 5 + phase;
    if (lvlEl) lvlEl.textContent = `FASE ${phase}`;
    if (goalEl) goalEl.textContent = `${mg.caughtInLevel}/${goal} 🪙`;
    if (livesEl) {
      livesEl.textContent =
        "♥".repeat(Math.max(0, mg.lives)) + "♡".repeat(Math.max(0, 3 - mg.lives));
    }
  }

  function stopArcadeGame(title, desc) {
    mg.running = false;
    if (mg.rafId) {
      cancelAnimationFrame(mg.rafId);
      mg.rafId = null;
    }
    const ov = document.getElementById("nc-pet-mg-overlay");
    const ovTitle = document.getElementById("nc-pet-mg-ov-title");
    const ovDesc = document.getElementById("nc-pet-mg-ov-desc");
    if (ov) ov.hidden = false;
    if (ovTitle && title) ovTitle.textContent = title;
    if (ovDesc && desc) ovDesc.textContent = desc;
    updateArcadeHud();
  }

  function startArcadeGame() {
    if (petState.away) return;
    if (petState.dead) {
      showNotification({
        appName: "Mascota",
        icon: "skull",
        title: `${petState.name} está KO`,
        message: "Compra un Desfibrilador en la tienda para revivirlo antes de jugar.",
        duration: 3200,
      });
      return;
    }
    if (petState.energy < 12) {
      showNotification({
        appName: "Mascota",
        icon: "bolt",
        title: "Sin energía para jugar",
        message: `${petState.name} necesita descansar. Pulsa Dormir para regenerar energía.`,
        duration: 3200,
      });
      return;
    }

    if (petState.sleeping) {
      petState.sleeping = false;
    }

    // Coste inicial de energía al empezar la partida (evita spam de clics por dinero)
    petState.energy = clampStat(petState.energy - 8);
    if (petState.energy <= 10) {
      damagePet(8, "Jugar exhausto le ha pasado factura a su salud.");
    }
    savePetState();
    renderPetUI();

    const canvas = document.getElementById("nc-pet-mg-canvas");
    if (!canvas) return;

    const phase = petState.arcadeLevel || 1;
    mg.running = true;
    mg.playerX = canvas.width / 2;
    mg.targetX = canvas.width / 2;
    mg.items = [];
    mg.caughtInLevel = 0;
    mg.goalForLevel = 5 + phase;
    mg.lives = 3;
    mg.spawnTimer = 0;
    mg.drainTick = 0;
    mg.lastFrame = performance.now();

    const ov = document.getElementById("nc-pet-mg-overlay");
    if (ov) ov.hidden = true;
    updateArcadeHud();

    if (mg.rafId) cancelAnimationFrame(mg.rafId);
    mg.rafId = requestAnimationFrame(loopArcadeGame);
  }

  function loopArcadeGame(now) {
    if (!mg.running) return;
    const canvas = document.getElementById("nc-pet-mg-canvas");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const dt = Math.min(0.05, (now - mg.lastFrame) / 1000);
    mg.lastFrame = now;

    // Drenaje progresivo de energía mientras juega; si se queda sin energía y sigue, baja vida
    mg.drainTick += dt;
    if (mg.drainTick >= 3.0) {
      mg.drainTick = 0;
      if (petState.energy > 0) {
        petState.energy = clampStat(petState.energy - 3);
      } else {
        damagePet(10, `${petState.name} jugó sin energía y perdió salud.`);
      }
      savePetState();
      renderPetUI();
      if (petState.dead) return;
    }

    const phase = petState.arcadeLevel || 1;
    const w = canvas.width;
    const h = canvas.height;

    // Movimiento del jugador (teclado o ratón dentro del canvas)
    const speed = 190;
    if (mg.keys.left) mg.targetX -= speed * dt;
    if (mg.keys.right) mg.targetX += speed * dt;
    mg.targetX = Math.max(16, Math.min(w - 16, mg.targetX));
    mg.playerX += (mg.targetX - mg.playerX) * Math.min(1, dt * 18);

    // Generar monedas, bombas y corazones según la fase
    mg.spawnTimer -= dt;
    if (mg.spawnTimer <= 0) {
      const interval = Math.max(0.32, 0.78 - phase * 0.05);
      mg.spawnTimer = interval;
      const roll = Math.random();
      const bombChance = Math.min(0.48, 0.24 + phase * 0.03);
      let type = "coin";
      if (roll < bombChance) type = "bomb";
      else if (roll > 0.92 && mg.lives < 3) type = "heart";

      mg.items.push({
        x: 16 + Math.random() * (w - 32),
        y: -10,
        vy: 56 + phase * 11 + Math.random() * 22,
        type,
      });
    }

    // Limpiar y dibujar fondo cuadriculado iFruit
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = "#0b0b0e";
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = "rgba(255,255,255,0.06)";
    ctx.lineWidth = 1;
    for (let gx = 0; gx < w; gx += 18) {
      ctx.beginPath();
      ctx.moveTo(gx, 0);
      ctx.lineTo(gx, h);
      ctx.stroke();
    }

    // Suelo
    ctx.fillStyle = "rgba(255,255,255,0.16)";
    ctx.fillRect(0, h - 4, w, 4);

    // Dibujar personaje
    const px = mg.playerX;
    const py = h - 16;
    ctx.fillStyle = "#e4e4e7";
    ctx.fillRect(px - 11, py - 10, 22, 18);
    ctx.fillRect(px - 8, py - 14, 4, 4);
    ctx.fillRect(px + 4, py - 14, 4, 4);
    ctx.fillStyle = "#101012";
    ctx.fillRect(px - 6, py - 6, 3, 3);
    ctx.fillRect(px + 3, py - 6, 3, 3);
    ctx.fillRect(px - 4, py + 1, 8, 2);

    // Actualizar y dibujar objetos que caen
    for (let i = mg.items.length - 1; i >= 0; i--) {
      const it = mg.items[i];
      it.y += it.vy * dt;

      // Colisión con jugador
      if (Math.abs(it.x - px) < 16 && Math.abs(it.y - py) < 14) {
        mg.items.splice(i, 1);
        if (it.type === "coin") {
          mg.caughtInLevel += 1;
          const coinGain = 2 + Math.floor(phase / 2);
          petState.coins += coinGain;
          petState.fun = clampStat(petState.fun + 4);
          addPetXp(8);

          // ¿Superó el nivel?
          if (mg.caughtInLevel >= mg.goalForLevel) {
            const bonus = 10 + phase * 4;
            petState.coins += bonus;
            petState.arcadeLevel = phase + 1;
            petState.fun = clampStat(petState.fun + 15);
            addPetXp(30);
            savePetState();
            renderPetUI();
            stopArcadeGame(
              `¡FASE ${phase} SUPERADA! (+${bonus} 🪙)`,
              `Subes a Fase ${petState.arcadeLevel}. Más velocidad y mejores premios.`,
            );
            return;
          }
          savePetState();
          renderPetUI();
        } else if (it.type === "heart") {
          mg.lives = Math.min(3, mg.lives + 1);
          updateArcadeHud();
        } else if (it.type === "bomb") {
          mg.lives -= 1;
          updateArcadeHud();
          if (mg.lives <= 0) {
            // Pierde: reinicia el progreso del nivel actual y baja un poco de ánimo
            petState.fun = clampStat(petState.fun - 8);
            savePetState();
            renderPetUI();
            stopArcadeGame(
              `¡BOMBA! FASE ${phase} REINICIADA`,
              "Has perdido las 3 vidas. Pulsa para reintentar esta fase.",
            );
            return;
          }
        }
        continue;
      }

      if (it.y > h + 12) {
        mg.items.splice(i, 1);
        continue;
      }

      // Render del objeto
      if (it.type === "coin") {
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc(it.x, it.y, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#101012";
        ctx.font = "bold 8px sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("$", it.x, it.y + 3);
      } else if (it.type === "heart") {
        ctx.fillStyle = "#d4d4d8";
        ctx.fillRect(it.x - 5, it.y - 5, 10, 10);
        ctx.fillStyle = "#101012";
        ctx.font = "bold 9px sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("+", it.x, it.y + 3);
      } else {
        // Bomba oscura con borde claro y X
        ctx.fillStyle = "#18181b";
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(it.x, it.y, 6.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#ffffff";
        ctx.font = "bold 8px sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("X", it.x, it.y + 3);
      }
    }

    mg.rafId = requestAnimationFrame(loopArcadeGame);
  }

  // Control por ratón en el canvas del minijuego
  document.addEventListener("pointermove", (e) => {
    if (!mg.running) return;
    const canvas = document.getElementById("nc-pet-mg-canvas");
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0) return;
    if (e.clientY >= rect.top - 30 && e.clientY <= rect.bottom + 30) {
      const relX = ((e.clientX - rect.left) / rect.width) * canvas.width;
      mg.targetX = Math.max(16, Math.min(canvas.width - 16, relX));
    }
  });

  document.addEventListener("keydown", (e) => {
    if (!mg.running) return;
    if (e.key === "ArrowLeft" || e.key.toLowerCase() === "a") mg.keys.left = true;
    if (e.key === "ArrowRight" || e.key.toLowerCase() === "d") mg.keys.right = true;
  });

  document.addEventListener("keyup", (e) => {
    if (e.key === "ArrowLeft" || e.key.toLowerCase() === "a") mg.keys.left = false;
    if (e.key === "ArrowRight" || e.key.toLowerCase() === "d") mg.keys.right = false;
  });

  // ================= COMPRA EN TIENDA (56 OBJETOS) =================
  function handlePetBuy(itemId) {
    const item = PET_SHOP_ITEMS.find((i) => i.id === itemId);
    if (!item) return;

    if (item.cat === "skin") {
      if (petState.unlockedSkins.includes(item.skinId)) {
        petState.skin = item.skinId;
        savePetState();
        renderPetUI();
        return;
      }
      if (petState.coins < item.cost) {
        showNotification({
          appName: "Mascota",
          icon: "alert-triangle",
          title: "Monedas insuficientes",
          message: `Necesitas ${item.cost} monedas. ¡Juega en Arcade para ganar!`,
          duration: 3000,
        });
        return;
      }
      petState.coins -= item.cost;
      petState.unlockedSkins.push(item.skinId);
      petState.skin = item.skinId;
      addPetXp(20);
      savePetState();
      renderPetUI();
      return;
    }

    if (item.cat === "bed") {
      if (petState.unlockedBeds.includes(item.bedId)) {
        petState.bed = item.bedId;
        savePetState();
        renderPetUI();
        return;
      }
      if (petState.coins < item.cost) {
        showNotification({
          appName: "Mascota",
          icon: "alert-triangle",
          title: "Monedas insuficientes",
          message: `Necesitas ${item.cost} monedas para comprar ${item.name}.`,
          duration: 3000,
        });
        return;
      }
      petState.coins -= item.cost;
      petState.unlockedBeds.push(item.bedId);
      petState.bed = item.bedId;
      addPetXp(30);
      showNotification({
        appName: "Mascota",
        icon: "bed",
        title: "Nueva cama equipada",
        message: `${item.name} (${item.speed}x velocidad de descanso).`,
        duration: 3200,
      });
      savePetState();
      renderPetUI();
      return;
    }

    if (petState.coins < item.cost) {
      showNotification({
        appName: "Mascota",
        icon: "alert-triangle",
        title: "Monedas insuficientes",
        message: `Necesitas ${item.cost} monedas para ${item.name}.`,
        duration: 3000,
      });
      return;
    }

    petState.coins -= item.cost;
    if (item.addFood) petState.foodStock += item.addFood;
    if (item.addWater) petState.waterStock += item.addWater;
    if (item.addMed) petState.medStock += item.addMed;
    if (item.addRevive) petState.reviveStock += item.addRevive;
    if (item.funBoost) petState.fun = clampStat(petState.fun + item.funBoost);
    if (item.healthBoost) petState.health = clampStat(petState.health + item.healthBoost);
    if (item.instantHeal) petState.health = clampStat(petState.health + item.instantHeal);
    if (item.instantFeed) {
      petState.hunger = clampStat(petState.hunger + item.instantFeed);
      petState.water = clampStat(petState.water + item.instantFeed);
    }
    if (item.instantEnergy) {
      petState.sleeping = false;
      petState.energy = clampStat(petState.energy + item.instantEnergy);
    }
    if (item.fullRestore) {
      petState.dead = false;
      petState.health = 100;
      petState.hunger = 100;
      petState.water = 100;
    }

    addPetXp(12);
    savePetState();
    renderPetUI();
  }

  function revivePet() {
    if (!petState.dead) {
      showNotification({
        appName: "Mascota",
        icon: "heart",
        title: `${petState.name} está vivo`,
        message: "Solo necesitas revivirlo si su vida llega a 0%.",
        duration: 2600,
      });
      return;
    }
    if (petState.reviveStock <= 0) {
      activePetSideTab = "shop";
      headerShopCat = "med";
      showNotification({
        appName: "Mascota",
        icon: "heartbeat",
        title: "Sin Desfibrilador",
        message: "Compra un Desfibrilador Portátil en la tienda (sección Salud).",
        duration: 3400,
      });
      renderPetUI();
      return;
    }
    petState.reviveStock -= 1;
    petState.dead = false;
    petState.sleeping = false;
    petState.health = 80;
    petState.energy = 60;
    petState.hunger = 65;
    petState.water = 65;
    petState.fun = 60;
    savePetState();
    renderPetUI();
    showNotification({
      appName: "Mascota",
      icon: "heartbeat",
      title: `¡${petState.name} ha revivido!`,
      message: "Aliméntalo y déjalo dormir para recuperar el 100%.",
      duration: 3500,
    });
  }

  function adoptNewPet() {
    const keptCoins = petState.coins;
    const keptSkins = petState.unlockedSkins;
    const keptBeds = petState.unlockedBeds;
    const keptBed = petState.bed;
    const keptName = petState.name;

    petState = defaultPetState();
    petState.name = keptName;
    petState.coins = keptCoins;
    petState.unlockedSkins = keptSkins;
    petState.unlockedBeds = keptBeds;
    petState.bed = keptBed;
    savePetState();
    renderPetUI();
    showNotification({
      appName: "Mascota",
      icon: "sparkles",
      title: "Nueva mascota adoptada",
      message: `${petState.name} comienza sano al 100% conservando tus monedas, camas y aspectos.`,
      duration: 3600,
    });
  }

  // ================= ACCIONES DEL DOCK SUPERIOR =================
  function handlePetAction(action) {
    if (petState.away && action !== "shop") return;

    if (action === "shop") {
      activePetSideTab = activePetSideTab === "shop" ? "game" : "shop";
      renderPetUI();
      return;
    }

    if (petState.dead) {
      if (action === "care") {
        revivePet();
      } else {
        showNotification({
          appName: "Mascota",
          icon: "skull",
          title: `${petState.name} está KO`,
          message: "Pulsa Revivir (con Desfibrilador) o adopta una nueva en Gestionar.",
          duration: 3200,
        });
      }
      return;
    }

    if (action === "sleep") {
      if (mg.running) stopArcadeGame("PARTIDA PAUSADA", "Tu mascota se ha ido a dormir.");
      petState.sleeping = !petState.sleeping;
      savePetState();
      renderPetUI();
      return;
    }

    if (petState.sleeping) {
      petState.sleeping = false;
    }

    if (action === "feed") {
      if (petState.foodStock <= 0) {
        activePetSideTab = "shop";
        headerShopCat = "food";
        showNotification({
          appName: "Mascota",
          icon: "apple",
          title: "Sin comida en inventario",
          message: "Compra raciones de comida en la tienda de mascota.",
          duration: 3000,
        });
        renderPetUI();
        return;
      }
      petState.foodStock -= 1;
      petState.hunger = clampStat(petState.hunger + 26);
      addPetXp(10);
    } else if (action === "water") {
      if (petState.waterStock <= 0) {
        activePetSideTab = "shop";
        headerShopCat = "drink";
        showNotification({
          appName: "Mascota",
          icon: "droplet",
          title: "Sin agua en inventario",
          message: "Compra botellas de agua o bebidas en la tienda.",
          duration: 3000,
        });
        renderPetUI();
        return;
      }
      petState.waterStock -= 1;
      petState.water = clampStat(petState.water + 30);
      addPetXp(8);
    } else if (action === "care") {
      if (petState.medStock <= 0) {
        activePetSideTab = "shop";
        headerShopCat = "med";
        showNotification({
          appName: "Mascota",
          icon: "heart",
          title: "Sin botiquines",
          message: "Compra vendas o botiquines en la tienda (Salud).",
          duration: 3000,
        });
        renderPetUI();
        return;
      }
      petState.medStock -= 1;
      petState.health = clampStat(petState.health + 28);
      addPetXp(12);
    } else if (action === "play") {
      activePetSideTab = "game";
      startArcadeGame();
      return;
    }

    savePetState();
    renderPetUI();
  }

  document.addEventListener("click", (e) => {
    const actBtn = e.target.closest("[data-pet-act]");
    if (actBtn) {
      e.stopPropagation();
      handlePetAction(actBtn.dataset.petAct);
      return;
    }

    const sideTabBtn = e.target.closest("[data-pet-side]");
    if (sideTabBtn) {
      e.stopPropagation();
      activePetSideTab = sideTabBtn.dataset.petSide || "game";
      renderPetUI();
      return;
    }

    const headerCatBtn = e.target.closest("[data-pet-cat]");
    if (headerCatBtn) {
      e.stopPropagation();
      headerShopCat = headerCatBtn.dataset.petCat || "all";
      document.querySelectorAll("[data-pet-cat]").forEach((b) => {
        b.classList.toggle("active", b === headerCatBtn);
      });
      renderPetShopLists();
      return;
    }

    const setCatBtn = e.target.closest("[data-pet-set-cat]");
    if (setCatBtn) {
      e.stopPropagation();
      settingsShopCat = setCatBtn.dataset.petSetCat || "all";
      document.querySelectorAll("[data-pet-set-cat]").forEach((b) => {
        b.classList.toggle("active", b === setCatBtn);
      });
      renderPetShopLists();
      return;
    }

    const buyBtn = e.target.closest("[data-pet-buy]");
    if (buyBtn) {
      e.stopPropagation();
      handlePetBuy(buyBtn.dataset.petBuy);
      return;
    }

    if (e.target.closest("#nc-pet-mg-start-btn")) {
      e.stopPropagation();
      startArcadeGame();
      return;
    }

    if (e.target.closest("#nc-pet-open-settings-btn")) {
      e.stopPropagation();
      if (desktopStatusbarEl) {
        desktopStatusbarEl.classList.remove("expanded");
        desktopStatusbarEl.style.height = "";
        setTimeout(syncHeaderHeight, 10);
      }
      openSettings();
      setTimeout(() => setActiveSettingsTab("pet"), 25);
      return;
    }

    if (
      e.target.closest("#nc-pet-call-back-btn") ||
      e.target.closest("#pet-btn-toggle-away")
    ) {
      e.stopPropagation();
      petState.away = !petState.away;
      if (!petState.away) petState.sleeping = false;
      savePetState();
      renderPetUI();
      return;
    }

    if (e.target.closest("#pet-btn-revive-settings")) {
      e.stopPropagation();
      revivePet();
      return;
    }

    if (e.target.closest("#pet-btn-adopt-new")) {
      e.stopPropagation();
      adoptNewPet();
      return;
    }

    if (e.target.closest("#pet-btn-save-name")) {
      e.stopPropagation();
      const inp = document.getElementById("pet-input-name");
      const nextName = (inp?.value || "").trim().toUpperCase();
      if (nextName) {
        petState.name = nextName.slice(0, 16);
        savePetState();
        renderPetUI();
        showNotification({
          appName: "Mascota",
          icon: "check",
          title: "Nombre actualizado",
          message: `Tu mascota ahora se llama ${petState.name}.`,
          duration: 2600,
        });
      }
      return;
    }
  });

  document.addEventListener("change", (e) => {
    if (e.target.id === "pet-toggle-always-active") {
      petState.alwaysInHeader = e.target.checked;
      if (petState.alwaysInHeader) petState.away = false;
      savePetState();
      renderPetUI();
    } else if (e.target.id === "pet-toggle-hunger-alerts") {
      petState.hungerAlerts = e.target.checked;
      savePetState();
    }
  });

  // ================= CICLO PASIVO CADA 15 SEGUNDOS =================
  // - Dormir regenera Energía pasivamente según el multiplicador de la Cama
  // - Con Comida >= 85% y Agua >= 85% cura la Vida pasivamente (+4% cada ciclo)
  // - Si Comida o Agua llegan a 0%, pierde Vida pasivamente
  setInterval(() => {
    if (!state.hasBooted || petState.away || petState.dead) return;

    if (petState.sleeping) {
      const bed = getEquippedBed();
      const regen = Math.round(6 * (bed.speed || 1.0));
      petState.energy = clampStat(petState.energy + regen);
      petState.hunger = clampStat(petState.hunger - 1);
      petState.water = clampStat(petState.water - 1);
      if (petState.energy >= 100) {
        petState.sleeping = false;
        showNotification({
          appName: "Mascota",
          icon: "bolt",
          title: `${petState.name} ha despertado al 100%`,
          message: `Energía restaurada por completo en ${bed.name}.`,
          duration: 3200,
        });
      }
    } else {
      petState.hunger = clampStat(petState.hunger - 2);
      petState.water = clampStat(petState.water - 2);
      petState.energy = clampStat(petState.energy - 1);
      petState.fun = clampStat(petState.fun - 1);

      if (!petState.alwaysInHeader && petState.energy <= 12) {
        petState.away = true;
      }
    }

    // Regeneración pasiva de Vida cuando está bien alimentado e hidratado
    if (petState.hunger >= 85 && petState.water >= 85 && petState.health < 100) {
      petState.health = clampStat(petState.health + 4);
    }

    // Daño pasivo si pasa hambre o sed extrema
    if (petState.hunger === 0 || petState.water === 0) {
      damagePet(5, `${petState.name} sufrió desnutrición o deshidratación.`);
    }

    const now = Date.now();
    if (
      petState.hungerAlerts &&
      !petState.dead &&
      (petState.hunger <= 25 || petState.water <= 25) &&
      now - (petState.lastAlertAt || 0) > 240000
    ) {
      petState.lastAlertAt = now;
      showNotification({
        appName: "Mascota",
        icon: "apple",
        title: `${petState.name} necesita comida o agua`,
        message: "Despliega el panel superior para alimentarlo.",
        duration: 4200,
      });
    }

    savePetState();
    renderPetUI();
  }, 15000);

  window.addEventListener("message", ({ data }) => {
    if (data?.action === "openPhone") {
      setTimeout(() => {
        loadPetState();
        renderPetUI();
      }, 30);
    }
  });

  loadPetState();
  renderPetUI();
})();
