import json
import os

# Noms des fichiers source et cible
FILE_COUNTRIES = "countries.json"
FILE_POPULATION = "country-data.json"
FILE_RANKINGS = "geopolitical_countries_ranking.json"
FILE_GAME_DATA = "geopolitical_game_countries.json"

def merge_all_data():
    print("🔄 Démarrage de la fusion des fichiers géopolitiques (mode hors-ligne)...")

    # 1. Charger le fichier countries.json existant (s'il existe, sinon on initialise une liste vide)
    countries_dict = {}
    if os.path.exists(FILE_COUNTRIES):
        with open(FILE_COUNTRIES, "r", encoding="utf-8") as f:
            try:
                data = json.load(f)
                existing_list = data.get("countries", [])
                for c in existing_list:
                    if "code" in c:
                        countries_dict[c["code"]] = c
                print(f"✅ Chargé : {FILE_COUNTRIES} ({len(countries_dict)} pays existants)")
            except json.JSONDecodeError:
                print(f"⚠️ {FILE_COUNTRIES} était vide ou corrompu, recréation...")

    # 2. Intégrer les données de geopolitical_countries_ranking.json (Scores, Notes, Rangs)
    if os.path.exists(FILE_RANKINGS):
        with open(FILE_RANKINGS, "r", encoding="utf-8") as f:
            rankings_data = json.load(f)
            for item in rankings_data.get("countries", []):
                code = item.get("code")
                if code:
                    if code not in countries_dict:
                        countries_dict[code] = {}
                    # Met à jour / ajoute les champs sans écraser l'existant
                    for key, val in item.items():
                        countries_dict[code][key] = val
        print(f"✅ Intégré : {FILE_RANKINGS}")
    else:
        print(f"⚠️ Avertissement : {FILE_RANKINGS} introuvable.")

    # 3. Intégrer les données de geopolitical_game_countries.json (Ressources, Tourisme, Alliances, Conflits)
    if os.path.exists(FILE_GAME_DATA):
        with open(FILE_GAME_DATA, "r", encoding="utf-8") as f:
            game_data = json.load(f)
            for item in game_data.get("countries", []):
                code = item.get("code")
                if code:
                    if code not in countries_dict:
                        countries_dict[code] = {}
                    for key, val in item.items():
                        countries_dict[code][key] = val
        print(f"✅ Intégré : {FILE_GAME_DATA}")
    else:
        print(f"⚠️ Avertissement : {FILE_GAME_DATA} introuvable.")

    # 4. Copier la population depuis country-data.json
    if os.path.exists(FILE_POPULATION):
        with open(FILE_POPULATION, "r", encoding="utf-8") as f:
            pop_data = json.load(f)
            pop_injected = 0
            for code, info in pop_data.items():
                if code == "World":
                    continue  # On ignore l'entrée globale 'World' pour les pays
                if code in countries_dict:
                    pop_value = info.get("population")
                    if pop_value is not None:
                        countries_dict[code]["population"] = pop_value
                        pop_injected += 1
            print(f"✅ Population injectée pour {pop_injected} pays depuis {FILE_POPULATION}")
    else:
        print(f"⚠️ Avertissement : {FILE_POPULATION} introuvable.")

    # 5. Préparer la structure finale propre pour countries.json
    final_countries_list = list(countries_dict.values())
    
    # Tri optionnel par rang mondial s'il existe
    try:
        final_countries_list.sort(key=lambda x: x.get("global_rank", 999))
    except Exception:
        pass

    final_output = {
        "description": "Unified Geopolitical Strategy Dataset for all countries.",
        "total_countries": len(final_countries_list),
        "countries": final_countries_list
    }

    # 6. Écriture du fichier final unifié
    with open(FILE_COUNTRIES, "w", encoding="utf-8") as f:
        json.dump(final_output, f, ensure_ascii=False, indent=2)

    print(f"🎉 Fusion réussie ! Fichier '{FILE_COUNTRIES}' mis à jour avec succès ({len(final_countries_list)} pays au total).")

if __name__ == "__main__":
    merge_all_data()