package lt.ktu.fantasy.vartotojas;

import org.springframework.stereotype.Service;

// Rolės atskiro stulpelio nėra: vartotojas yra administratorius, jei jo id yra lentelėje administratorius,
// lygos administratorius – jei lentelėje lygos_administratorius, kitu atveju – paprastas IS naudotojas.
@Service
public class VartotojoRole {

    private final AdministratoriusRepository administratoriai;
    private final LygosAdministratoriusRepository lygosAdministratoriai;

    public VartotojoRole(AdministratoriusRepository administratoriai,
                         LygosAdministratoriusRepository lygosAdministratoriai) {
        this.administratoriai = administratoriai;
        this.lygosAdministratoriai = lygosAdministratoriai;
    }

    public String nustatyti(Vartotojas v) {
        if (administratoriai.existsById(v.getId())) {
            return "ADMINISTRATORIUS";
        }
        if (lygosAdministratoriai.existsById(v.getId())) {
            return "LYGOS_ADMINISTRATORIUS";
        }
        return "IS_NAUDOTOJAS";
    }
}
