import { describe, expect, it } from "vitest";
import { KNOWN_VERBS, pickForm, TENSES, verbForms, type TenseId } from "./french-verbs";
import { sampleData } from "./sample";

const of = (verb: string, tense: TenseId) =>
  verbForms(verb)!.filter((form) => form.tense === tense);
const texts = (verb: string, tense: TenseId) => of(verb, tense).map((f) => f.text);
const turkish = (verb: string, tense: TenseId) => of(verb, tense).map((f) => f.turkish);

describe("Fransızca çekimler", () => {
  it("örnek gruptaki bütün fiilleri kapsar", () => {
    const fronts = sampleData.groups[0].cards.map((card) => card.front);
    expect([...KNOWN_VERBS].sort()).toEqual([...fronts].sort());
    for (const verb of fronts) {
      const forms = verbForms(verb)!;
      expect(forms).toHaveLength(TENSES.length * 6);
      expect(forms.every((f) => !/undefined|NaN/.test(f.text + f.spoken + f.turkish))).toBe(true);
    }
  });

  it("être ile çekilen geçmişte uyumu yazar ama okumaz", () => {
    expect(texts("aller", "passe")).toEqual([
      "je suis allé(e)",
      "tu es allé(e)",
      "il / elle est allé(e)",
      "nous sommes allé(e)s",
      "vous êtes allé(e)(s)",
      "ils / elles sont allé(e)s",
    ]);
    expect(of("aller", "passe").map((f) => f.spoken)[2]).toBe("il est allé");
  });

  it("je, ünlüden önce j' olur", () => {
    expect(texts("écrire", "present")[0]).toBe("j'écris");
    expect(texts("être", "imparfait")[0]).toBe("j'étais");
    expect(texts("parler", "passe")[0]).toBe("j'ai parlé");
    expect(texts("parler", "present")[0]).toBe("je parle");
  });

  it("düzensiz kökleri kullanır", () => {
    expect(texts("faire", "imparfait")[3]).toBe("nous faisions");
    expect(texts("appeler", "futur")[0]).toBe("j'appellerai");
    expect(texts("prendre", "futur")[1]).toBe("tu prendras");
  });

  it("mastarı büyük harf ve boşlukla da tanır, başka kelimeyi tanımaz", () => {
    expect(verbForms(" Être ")).not.toBeNull();
    expect(verbForms("la maison")).toBeNull();
    expect(verbForms("constructor")).toBeNull();
  });
});

describe("Türkçe karşılıklar", () => {
  it("ünlü uyumuna uyar", () => {
    expect(turkish("aller", "present")).toEqual([
      "ben gidiyorum",
      "sen gidiyorsun",
      "o gidiyor",
      "biz gidiyoruz",
      "siz gidiyorsunuz",
      "onlar gidiyorlar",
    ]);
    expect(turkish("aller", "passe")[4]).toBe("siz gittiniz");
    expect(turkish("voir", "passe").slice(4)).toEqual(["siz gördünüz", "onlar gördüler"]);
    expect(turkish("parler", "passe").slice(4)).toEqual(["siz konuştunuz", "onlar konuştular"]);
    expect(turkish("aller", "futur")).toEqual([
      "ben gideceğim",
      "sen gideceksin",
      "o gidecek",
      "biz gideceğiz",
      "siz gideceksiniz",
      "onlar gidecekler",
    ]);
    expect(turkish("faire", "futur")[4]).toBe("siz yapacaksınız");
    expect(turkish("lire", "imparfait")[5]).toBe("onlar okuyorlardı");
  });
});

describe("pickForm", () => {
  const forms = verbForms("aller")!;
  it("hem şimdiki hem diğer zamanlardan seçer", () => {
    expect(pickForm(forms, () => 0).text).toBe("je vais");
    expect(pickForm(forms, () => 0.99).text).toBe("ils / elles iront");
  });
});
