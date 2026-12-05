# Fantasy krepšinis.

- **backend/** – Java 21, Spring Boot 3, Spring Security, JPA, MySQL, Flyway
- **frontend/** – React 18, TypeScript, Vite, MUI, Axios, React Hook Form + Zod

## Ko reikia kompiuteryje

- Java 21 (JDK)
- Node.js 20 arba naujesnis
- XAMPP (MySQL ir phpMyAdmin)
- IntelliJ IDEA (backend) ir VS Code ar kita (frontend)

## Kaip paleisti

1. **Duomenų bazė**: XAMPP Control Panel paspauskite **Start** prie **MySQL** ir **Apache** (Apache reikia phpMyAdmin).
   Tik pirmą kartą: atidarykite http://localhost/phpmyadmin → skirtukas **SQL** → paleiskite:

   ```sql
   CREATE DATABASE fantasy CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
   ```

   Lentelių kurti nereikia – jas sukurs backend (Flyway) pirmą kartą pasileidęs.
   Prisijungiama kaip `root` be slaptažodžio (XAMPP numatytasis). Jei jūsų root turi slaptažodį,
   įrašykite jį `backend/src/main/resources/application.yml`, bet to pakeitimo necommitinkite.

2. **Backend**: IntelliJ atidarykite aplanką `backend` (atpažins `pom.xml`) ir paleiskite `FantasyApplication`.
   Pirmą kartą IntelliJ parsisiųs bibliotekas, tai užtrunka. Paleidus Flyway pats sukuria lenteles.
   Backend veikia adresu http://localhost:8080

3. **Frontend**:

   ```
   cd frontend
   npm install
   npm run dev
   ```

   Atidarykite http://localhost:5173

### Testinės paskyros

| Prisijungimo vardas | Slaptažodis | Rolė             |
| ------------------- | ----------- | ---------------- |
| admin               | admin123    | ADMINISTRATORIUS |
| jonas               | jonas123    | IS_NAUDOTOJAS    |

Rolės stulpelio nėra: vartotojas yra administratorius, jei jo id yra lentelėje `administratorius`,
lygos administratorius – jei lentelėje `lygos_administratorius` (žr. `VartotojoRole.java`).

## Prisijungimas per Google

Registracija ir prisijungimas per Google yra vienas veiksmas: jei vartotojo su tokiu el. paštu nėra, sukuriama
nauja paskyra, jei yra – jis tiesiog prijungiamas. Be `GOOGLE_CLIENT_ID` backend vis tiek pasileidžia,
tik Google mygtukas prisijungimo lange nerodomas.

**1. Google Cloud (vieną kartą, daro vienas komandos narys)**

1. https://console.cloud.google.com → **New Project** (pvz. `Fantasy krepsinis`).
2. **APIs & Services** → **OAuth consent screen** (arba **Google Auth Platform**) → **Get started**:
   pavadinimas, el. paštas, **Audience: External**.
3. **Audience** → **Test users** → **Add users**: pridėkite el. paštus, kuriais testuosite (kitaip Google neleis prisijungti).
4. **Clients** → **Create client** → **Web application**, **Authorized JavaScript origins**: `http://localhost:5173`
   (redirect URI nereikia).
5. Nukopijuokite **Client ID** (baigiasi `.apps.googleusercontent.com`) ir pasidalinkite juo komandoje privačiai.
   Į kodą ar `application.yml` jo nerašykite.

**2. Kiekvienas komandos narys**

IntelliJ → konfigūracija `FantasyApplication` → **Edit Configurations...** → **Environment variables**
(jei lauko nėra: **Modify options** → **Environment variables**) ir įrašykite, kintamuosius skirdami kabliataškiu:

```
GOOGLE_CLIENT_ID=jūsų_id.apps.googleusercontent.com
```

Tada **Apply** → **OK** ir paleiskite backend iš naujo (kintamieji pritaikomi tik paleidžiant).

**3. Patikrinimas**: http://localhost:8080/api/auth/google/klientas turi grąžinti `{"clientId":"..."}`,
o http://localhost:5173/prisijungimas lange (Ctrl+F5) turi atsirasti Google mygtukas.
