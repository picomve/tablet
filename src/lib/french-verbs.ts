/** Örnek gruptaki 50 fiilin dört zamandaki çekimleri ve Türkçeleri. */

export const TENSES = [
  { id: "present", name: "Şimdiki zaman", french: "présent" },
  { id: "passe", name: "Geçmiş zaman", french: "passé composé" },
  { id: "imparfait", name: "Süregelen geçmiş", french: "imparfait" },
  { id: "futur", name: "Gelecek zaman", french: "futur simple" },
] as const;

export type TenseId = (typeof TENSES)[number]["id"];

export type VerbForm = {
  tense: TenseId;
  /** Ekranda görünen hali: "il / elle est allé(e)". */
  text: string;
  /** Seslendirilen hali: "il est allé". */
  spoken: string;
  turkish: string;
};

type Verb = {
  /** Altı şahsın şimdiki zamanı; düzenli -er fiillerinde yazılmaz. */
  present?: string;
  /** Yalnızca "nous" kökünden çıkmıyorsa. */
  imparfaitStem?: string;
  /** Yalnızca mastardan çıkmıyorsa. */
  futurStem?: string;
  /** Geçmiş ortaç; düzenli -er fiillerinde yazılmaz. */
  participle?: string;
  etre?: true;
  /** Üçüncü tekil: "gidiyor, gitti, gidecek". */
  turkish: string;
  /** Kurala uymayan Türkçe zamanlar, altı şahıs. */
  turkishOverrides?: Partial<Record<TenseId, string>>;
};

const VERBS: Record<string, Verb> = {
  être: {
    present: "suis es est sommes êtes sont",
    imparfaitStem: "ét",
    futurStem: "ser",
    participle: "été",
    turkish: "oluyor, oldu, olacak",
    turkishOverrides: {
      present: "…-im, …-sin, …-dir, …-iz, …-siniz, …-dirler",
      imparfait: "idim, idin, idi, idik, idiniz, idiler",
    },
  },
  avoir: {
    present: "ai as a avons avez ont",
    futurStem: "aur",
    participle: "eu",
    turkish: "sahip oluyor, sahip oldu, sahip olacak",
    turkishOverrides: {
      present: "sahibim, sahipsin, sahip, sahibiz, sahipsiniz, sahipler",
      imparfait: "sahiptim, sahiptin, sahipti, sahiptik, sahiptiniz, sahiptiler",
    },
  },
  faire: {
    present: "fais fais fait faisons faites font",
    futurStem: "fer",
    participle: "fait",
    turkish: "yapıyor, yaptı, yapacak",
  },
  dire: {
    present: "dis dis dit disons dites disent",
    participle: "dit",
    turkish: "söylüyor, söyledi, söyleyecek",
  },
  aller: {
    present: "vais vas va allons allez vont",
    futurStem: "ir",
    participle: "allé",
    etre: true,
    turkish: "gidiyor, gitti, gidecek",
  },
  voir: {
    present: "vois vois voit voyons voyez voient",
    futurStem: "verr",
    participle: "vu",
    turkish: "görüyor, gördü, görecek",
  },
  savoir: {
    present: "sais sais sait savons savez savent",
    futurStem: "saur",
    participle: "su",
    // "J'ai su" bilgiyi o an edinmektir, bu yüzden "öğrendim".
    turkish: "biliyor, öğrendi, bilecek",
  },
  pouvoir: {
    present: "peux peux peut pouvons pouvez peuvent",
    futurStem: "pourr",
    participle: "pu",
    turkish: "yapabiliyor, yapabildi, yapabilecek",
  },
  vouloir: {
    present: "veux veux veut voulons voulez veulent",
    futurStem: "voudr",
    participle: "voulu",
    turkish: "istiyor, istedi, isteyecek",
  },
  venir: {
    present: "viens viens vient venons venez viennent",
    futurStem: "viendr",
    participle: "venu",
    etre: true,
    turkish: "geliyor, geldi, gelecek",
  },
  devoir: {
    present: "dois dois doit devons devez doivent",
    futurStem: "devr",
    participle: "dû",
    turkish: "zorunda kalıyor, zorunda kaldı, zorunda kalacak",
    turkishOverrides: {
      present: "zorundayım, zorundasın, zorunda, zorundayız, zorundasınız, zorundalar",
      imparfait:
        "zorundaydım, zorundaydın, zorundaydı, zorundaydık, zorundaydınız, zorundaydılar",
    },
  },
  prendre: {
    present: "prends prends prend prenons prenez prennent",
    participle: "pris",
    turkish: "alıyor, aldı, alacak",
  },
  trouver: { turkish: "buluyor, buldu, bulacak" },
  donner: { turkish: "veriyor, verdi, verecek" },
  parler: { turkish: "konuşuyor, konuştu, konuşacak" },
  mettre: {
    present: "mets mets met mettons mettez mettent",
    participle: "mis",
    turkish: "koyuyor, koydu, koyacak",
  },
  passer: { etre: true, turkish: "geçiyor, geçti, geçecek" },
  regarder: { turkish: "bakıyor, baktı, bakacak" },
  aimer: { turkish: "seviyor, sevdi, sevecek" },
  croire: {
    present: "crois crois croit croyons croyez croient",
    participle: "cru",
    turkish: "inanıyor, inandı, inanacak",
  },
  demander: { turkish: "soruyor, sordu, soracak" },
  rester: { etre: true, turkish: "kalıyor, kaldı, kalacak" },
  répondre: {
    present: "réponds réponds répond répondons répondez répondent",
    participle: "répondu",
    turkish: "cevap veriyor, cevap verdi, cevap verecek",
  },
  entendre: {
    present: "entends entends entend entendons entendez entendent",
    participle: "entendu",
    turkish: "duyuyor, duydu, duyacak",
  },
  penser: { turkish: "düşünüyor, düşündü, düşünecek" },
  arriver: { etre: true, turkish: "varıyor, vardı, varacak" },
  connaître: {
    present: "connais connais connaît connaissons connaissez connaissent",
    participle: "connu",
    turkish: "tanıyor, tanıdı, tanıyacak",
  },
  devenir: {
    present: "deviens deviens devient devenons devenez deviennent",
    futurStem: "deviendr",
    participle: "devenu",
    etre: true,
    turkish: "haline geliyor, haline geldi, haline gelecek",
  },
  sentir: {
    present: "sens sens sent sentons sentez sentent",
    participle: "senti",
    turkish: "hissediyor, hissetti, hissedecek",
  },
  sembler: { turkish: "gibi görünüyor, gibi göründü, gibi görünecek" },
  tenir: {
    present: "tiens tiens tient tenons tenez tiennent",
    futurStem: "tiendr",
    participle: "tenu",
    turkish: "tutuyor, tuttu, tutacak",
  },
  comprendre: {
    present: "comprends comprends comprend comprenons comprenez comprennent",
    participle: "compris",
    turkish: "anlıyor, anladı, anlayacak",
  },
  rendre: {
    present: "rends rends rend rendons rendez rendent",
    participle: "rendu",
    turkish: "geri veriyor, geri verdi, geri verecek",
  },
  attendre: {
    present: "attends attends attend attendons attendez attendent",
    participle: "attendu",
    turkish: "bekliyor, bekledi, bekleyecek",
  },
  sortir: {
    present: "sors sors sort sortons sortez sortent",
    participle: "sorti",
    etre: true,
    turkish: "dışarı çıkıyor, dışarı çıktı, dışarı çıkacak",
  },
  vivre: {
    present: "vis vis vit vivons vivez vivent",
    participle: "vécu",
    turkish: "yaşıyor, yaşadı, yaşayacak",
  },
  entrer: { etre: true, turkish: "giriyor, girdi, girecek" },
  porter: { turkish: "taşıyor, taşıdı, taşıyacak" },
  chercher: { turkish: "arıyor, aradı, arayacak" },
  revenir: {
    present: "reviens reviens revient revenons revenez reviennent",
    futurStem: "reviendr",
    participle: "revenu",
    etre: true,
    turkish: "geri geliyor, geri geldi, geri gelecek",
  },
  appeler: {
    present: "appelle appelles appelle appelons appelez appellent",
    futurStem: "appeller",
    turkish: "çağırıyor, çağırdı, çağıracak",
  },
  mourir: {
    present: "meurs meurs meurt mourons mourez meurent",
    futurStem: "mourr",
    participle: "mort",
    etre: true,
    turkish: "ölüyor, öldü, ölecek",
  },
  partir: {
    present: "pars pars part partons partez partent",
    participle: "parti",
    etre: true,
    turkish: "ayrılıyor, ayrıldı, ayrılacak",
  },
  jeter: {
    present: "jette jettes jette jetons jetez jettent",
    futurStem: "jetter",
    turkish: "atıyor, attı, atacak",
  },
  suivre: {
    present: "suis suis suit suivons suivez suivent",
    participle: "suivi",
    turkish: "takip ediyor, takip etti, takip edecek",
  },
  écrire: {
    present: "écris écris écrit écrivons écrivez écrivent",
    participle: "écrit",
    turkish: "yazıyor, yazdı, yazacak",
  },
  montrer: { turkish: "gösteriyor, gösterdi, gösterecek" },
  tomber: { etre: true, turkish: "düşüyor, düştü, düşecek" },
  ouvrir: {
    present: "ouvre ouvres ouvre ouvrons ouvrez ouvrent",
    participle: "ouvert",
    turkish: "açıyor, açtı, açacak",
  },
  lire: {
    present: "lis lis lit lisons lisez lisent",
    participle: "lu",
    turkish: "okuyor, okudu, okuyacak",
  },
};

const SHOWN_PRONOUNS = ["je", "tu", "il / elle", "nous", "vous", "ils / elles"];
const SPOKEN_PRONOUNS = ["je", "tu", "il", "nous", "vous", "ils"];
const TURKISH_PRONOUNS = ["ben", "sen", "o", "biz", "siz", "onlar"];
const AGREEMENT = ["(e)", "(e)", "(e)", "(e)s", "(e)(s)", "(e)s"];
const PRESENT_ER = ["e", "es", "e", "ons", "ez", "ent"];
const IMPARFAIT = ["ais", "ais", "ait", "ions", "iez", "aient"];
const FUTUR = ["ai", "as", "a", "ons", "ez", "ont"];

function presentOf(infinitive: string, verb: Verb): string[] {
  return verb.present?.split(" ") ?? PRESENT_ER.map((end) => infinitive.slice(0, -2) + end);
}

function withPronoun(pronouns: string[], person: number, form: string): string {
  if (person === 0 && /^[aeiouéêh]/.test(form)) return `j'${form}`;
  return `${pronouns[person]} ${form}`;
}

/** Üçüncü tekil halden altı şahsı üretir: gidiyor → gidiyorum, gidiyorsun… */
function turkishForms(verb: Verb, tense: TenseId): string[] {
  const override = verb.turkishOverrides?.[tense];
  if (override) return override.split(", ");
  const [present, past, future] = verb.turkish.split(", ");
  switch (tense) {
    case "present":
      return ["um", "sun", "", "uz", "sunuz", "lar"].map((end) => present + end);
    case "imparfait":
      return ["dum", "dun", "du", "duk", "dunuz", "lardı"].map((end) => present + end);
    case "passe": {
      const vowel = past.slice(-1);
      const plural = "iü".includes(vowel) ? "ler" : "lar";
      return ["m", "n", "", "k", `n${vowel}z`, plural].map((end) => past + end);
    }
    case "futur": {
      const stem = future.slice(0, -1);
      const v = future.endsWith("cak") ? "ı" : "i";
      const plural = v === "ı" ? "lar" : "ler";
      return [`ğ${v}m`, `ks${v}n`, "k", `ğ${v}z`, `ks${v}n${v}z`, `k${plural}`].map(
        (end) => stem + end,
      );
    }
  }
}

function conjugate(infinitive: string, verb: Verb): VerbForm[] {
  const present = presentOf(infinitive, verb);
  const imparfaitStem = verb.imparfaitStem ?? present[3].slice(0, -3);
  const futurStem = verb.futurStem ?? infinitive.replace(/e$/, "");
  const participle = verb.participle ?? `${infinitive.slice(0, -2)}é`;
  const auxiliary = presentOf("", VERBS[verb.etre ? "être" : "avoir"]);

  const forms: Record<TenseId, (person: number) => string> = {
    present: (p) => present[p],
    passe: (p) => `${auxiliary[p]} ${participle}${verb.etre ? AGREEMENT[p] : ""}`,
    imparfait: (p) => imparfaitStem + IMPARFAIT[p],
    futur: (p) => futurStem + FUTUR[p],
  };

  return TENSES.flatMap(({ id }) => {
    const turkish = turkishForms(verb, id);
    return SHOWN_PRONOUNS.map((_, person) => {
      const form = forms[id](person);
      return {
        tense: id,
        text: withPronoun(SHOWN_PRONOUNS, person, form),
        spoken: withPronoun(SPOKEN_PRONOUNS, person, form).replace(/\([^)]*\)/g, ""),
        turkish: `${TURKISH_PRONOUNS[person]} ${turkish[person]}`,
      };
    });
  });
}

export const KNOWN_VERBS = Object.keys(VERBS);

/** Kartın ön yüzü bilinen bir mastarsa 24 çekimini, değilse null döner. */
export function verbForms(front: string): VerbForm[] | null {
  const key = front.trim().normalize("NFC").toLocaleLowerCase("fr");
  return Object.hasOwn(VERBS, key) ? conjugate(key, VERBS[key]) : null;
}

/** Rastgele bir çekim. En gerekli zaman olduğu için yarısı şimdiki zamandır. */
export function pickForm(forms: VerbForm[], random: () => number = Math.random): VerbForm {
  const present = random() < 0.5;
  const pool = forms.filter((form) => (form.tense === "present") === present);
  return pool[Math.floor(random() * pool.length)];
}
