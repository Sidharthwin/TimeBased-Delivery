import express from "express" ;
import prisma from "../config/database.js";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import authenticateToken from "../middleware/auth.middleware.js";
import { authorizeRoles } from "../middleware/role.middleware.js";
import { OAuth2Client } from "google-auth-library";
// const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);


const router = express.Router() ;



router.post("/register", async (req, res) => {
    try{
        const {name , email , password} = req.body // destructured extracting

        if(typeof name != "string" || typeof email != "string" || typeof password != "string"){
            return res.status(400).json({
                success: false ,
                message: "Name, email and password are required"

            })


        }

        const normalizedEmail = email.trim().toLowerCase() // this fixes the whitespaces and lowercases the email
        const normalizedName = name.trim()

        if(!normalizedName || !normalizedEmail || !password.trim()){// this checks if it is empty or not
            return res.status(400).json({ // see we need to put return here otherwise if it gives error it might happen the code still runs
                // remember invalid input is not a missing resource so we keep 400 not 404
                success: false ,
                message: "Name, email and password are required"
            })
        }

        if (password.length < 8) {
            return res.status(400).json({
                success: false,
                message: "Password must be at least 8 characters long"
            });
        }
        const existingUser = await prisma.user.findUnique({
            where : {email : normalizedEmail}
        })
        if(existingUser){
            return res.status(409).json({
                success : false ,
                message : "Email already registered"
            })
        }

        const passwordHash = await bcrypt.hash(password,12)
        const newUser = await prisma.user.create({
            data : {
                name : normalizedName ,
                email : normalizedEmail,
                passwordHash: passwordHash
            }
        })


        return res.status(201).json({
            success: true ,
            message: "User registered successfully",
            user: { // here we delibaretly exclude the password
                id: newUser.id ,
                name: newUser.name,
                email: newUser.email,
                platformRole: newUser.platformRole

            }
    })}
    catch (error) { // we used try-catch to handle unexpected error
        console.error("Registration error:", error);

        if(error.code === "P2002"){// if 2 people login at same time
            return res.status(409).json({
                success: false,
                message: "Email already registered"
            })
        }

        return res.status(500).json({//Unexpected server error
            success: false,
            message: "Internal server error"
        });

}
});

router.post("/login" , async (req,res) => { // login router
    try{
        const { email, password } = req.body;

        if(typeof email !== "string" ||typeof password !== "string" ||!email.trim() ||!password.trim()) {
            return res.status(400).json({
                success: false,
                message: "Email and password are required"
    });
}

    const normalizedEmail = email.trim().toLowerCase();

    const user = await prisma.user.findUnique( // finds the email in the database
        {where : {email : normalizedEmail}}
    )
    if (!user) {
        return res.status(401).json({
            success: false,
            message: "Invalid email or password"
    });
    }

    const passwordValid = user.passwordHash ? await bcrypt.compare(password, user.passwordHash) : false;
    // This ensures Google-only accounts cannot accidentally use password login.
    if(!passwordValid){
        return res.status(401).json({
            success: false,
            message:"Invalid email or password"

        })
    }
    if (!process.env.JWT_SECRET) {
        console.error("JWT_SECRET is not configured");
        return res.status(500).json({
            success: false,
            message: "Internal server error"
        });
    }

//Prevcious implemetation we did
    // const token = jwt.sign(
    //     { // this stores info. in the payload
    //         userId : user.id ,
    //         role : user.platformRole
    //     } ,

    //     process.env.JWT_SECRET, // 	Secret key used to sign the token (secret key accessed using proccess.env it access the env through key value pair , without exposing )

    //     {
    //         expiresIn : process.env.JWT_EXPIRES_IN || "1d" //
    //     }

    // )

// this take cares for all the people
    // Fetch memberships to distinguish regular customers from deactivated agency users.
    const memberships = await prisma.agencyUser.findMany({
        where: {
            userId: user.id
        },
        select: {
            agencyId: true,
            role: true,
            isActive: true
        }
    });

    const activeMemberships = memberships.filter((membership) => membership.isActive);

    if (
        user.platformRole !== "PLATFORM_ADMIN" &&
        memberships.length > 0 &&
        activeMemberships.length === 0
    ) {
        return res.status(401).json({
            success: false,
            message: "Invalid email or password"
        });
    }

    // Building the JWT payload
    const tokenPayload = {
        userId: user.id,
        role: user.platformRole
    };

    // Adding agency context when the user has exactly one active membership
    if (activeMemberships.length === 1) {
        tokenPayload.agencyId = activeMemberships[0].agencyId;
        tokenPayload.agencyRole = activeMemberships[0].role;
    }

    // A user with multiple memberships must select an agency separately.

    const token = jwt.sign(
        tokenPayload,
        process.env.JWT_SECRET,
        {
            expiresIn: process.env.JWT_EXPIRES_IN || "1d"
        }
    );
// This helps the frontend to identify which agency dashboard the user should access.
    return res.status(200).json({
    success: true,
    message: "Login successful",
    token,
    user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.platformRole,
        agency: activeMemberships.length === 1
            ? {
                id: activeMemberships[0].agencyId,
                role: activeMemberships[0].role
            }
            : null
    }
});

    }
    catch(error){
        console.error("Login error:", error)

        res.status(500).json({
            success : false,
            message: "Internal server error"

        })
    }

})
router.post("/google", async (req, res) => {
    const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);
    try {
        const { credential } = req.body;

        if (typeof credential !== "string" || !credential.trim()) {
            return res.status(400).json({
                success: false,
                message: "Google credential is required"
            });
        }

        if (!process.env.GOOGLE_CLIENT_ID || !process.env.JWT_SECRET) {
            console.error("Google or JWT configuration is missing");

            return res.status(500).json({
                success: false,
                message: "Internal server error"
            });
        }

        // Verify the Google ID token
        let payload;

        try {
            const ticket = await googleClient.verifyIdToken({
                idToken: credential,
                audience: process.env.GOOGLE_CLIENT_ID
            });

            payload = ticket.getPayload();
        } catch (error) {
            return res.status(401).json({
                success: false,
                message: "Invalid Google credential"
            });
        }

        // Validate Google's verified identity information
        if (!payload?.sub || !payload?.email || payload.email_verified !== true) {
            return res.status(401).json({
                success: false,
                message: "Google account email is not verified"
            });
        }

        const normalizedEmail = payload.email.trim().toLowerCase();

        // this Find's an existing account using Google's unique ID
        let user = await prisma.user.findUnique({
            where: {
                googleId: payload.sub
            }
        });

        // If this Google account is new, check for an existing email
        if (!user) {
            const existingEmail = await prisma.user.findUnique({
                where: {
                    email: normalizedEmail
                }
            });

            // Never silently link an existing password account
            if (existingEmail) {
                return res.status(409).json({
                    success: false,
                    message: "An account with this email already exists. Please log in using your existing method."
                });
            }

            // Create a new Google-only customer account
            user = await prisma.user.create({
                data: {
                    name: payload.name || null,
                    email: normalizedEmail,
                    googleId: payload.sub,
                    passwordHash: null,
                    platformRole: "CUSTOMER"
                }
            });
        }

        // Fetch agency memberships
        const memberships = await prisma.agencyUser.findMany({
            where: {
                userId: user.id
            },
            select: {
                agencyId: true,
                role: true,
                isActive: true
            }
        });

        const activeMemberships = memberships.filter(
            membership => membership.isActive
        );

        if (
            user.platformRole !== "PLATFORM_ADMIN" &&
            memberships.length > 0 &&
            activeMemberships.length === 0
        ) {
            return res.status(401).json({
                success: false,
                message: "Account access is inactive"
            });
        }

        // Generates our application's JWT
        const tokenPayload = {
            userId: user.id,
            role: user.platformRole
        };

        if (activeMemberships.length === 1) {
            tokenPayload.agencyId = activeMemberships[0].agencyId;
            tokenPayload.agencyRole = activeMemberships[0].role;
        }

        const token = jwt.sign(
            tokenPayload,
            process.env.JWT_SECRET,
            {
                expiresIn: process.env.JWT_EXPIRES_IN || "1d"
            }
        );

        // Sends the application token to the frontend
        return res.status(200).json({
            success: true,
            message: "Google login successful",
            token,
            user: {
                id: user.id,
                name: user.name,
                email: user.email,
                role: user.platformRole,
                agency: activeMemberships.length === 1
                    ? {
                        id: activeMemberships[0].agencyId,
                        role: activeMemberships[0].role
                    }
                    : null
            }
        });

    } catch (error) {
        console.error("Google login error:", error);

        if (error.code === "P2002") {
            return res.status(409).json({
                success: false,
                message: "An account with this Google identity or email already exists"
            });
        }

        return res.status(500).json({
            success: false,
            message: "Internal server error"
        });
    }
});

router.get("/me" , authenticateToken , (req,res)=>{
    return res.status(200).json({
        success: true,
        user: req.user
    })
})
router.get(
    "/admin-test",
    authenticateToken,
    authorizeRoles("PLATFORM_ADMIN"),
    (req, res) => {
        return res.json({
            success: true,
            message: "Platform Admin access granted",
            user: req.user
        });
    }
);


export default router ;
