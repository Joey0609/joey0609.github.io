import { Beam, IBeam, Rail } from "./engineering";
import { Beveled, Curve, Rod } from "./forms";
import { StaticBatch } from "./StaticBatch";
const steel = "#7b8e97",
	rail = "#d0ae68",
	dark = "#3e5260";
function Grating({
	y,
	width = 1.8,
	depth = 1.8,
}: {
	y: number;
	width?: number;
	depth?: number;
}) {
	return (
		<group>
			{[-width / 2, width / 2].map((x) => (
				<Beam
					key={x}
					a={[x, y, -depth / 2]}
					b={[x, y, depth / 2]}
					width={0.065}
					depth={0.065}
					color={steel}
				/>
			))}
			{[-depth / 2, depth / 2].map((z) => (
				<Beam
					key={z}
					a={[-width / 2, y, z]}
					b={[width / 2, y, z]}
					width={0.065}
					depth={0.065}
					color={steel}
				/>
			))}
			{Array.from({ length: Math.floor(width / 0.075) }, (_, i) => (
				<Beam
					key={i}
					a={[-width / 2 + 0.04 + i * 0.075, y, -depth / 2]}
					b={[-width / 2 + 0.04 + i * 0.075, y, depth / 2]}
					width={0.025}
					depth={0.018}
					color="#586a70"
				/>
			))}
			{Array.from({ length: 6 }, (_, i) => (
				<Beam
					key={`cross${i}`}
					a={[-width / 2, y + 0.012, -depth / 2 + (i * depth) / 5]}
					b={[width / 2, y + 0.012, -depth / 2 + (i * depth) / 5]}
					width={0.014}
					depth={0.018}
					color="#8e9b95"
				/>
			))}
		</group>
	);
}
/** Fixed service tower: flanged columns, gussets, stairs, lift and pipe racks. */
export function LaunchTower() {
	return (
		<StaticBatch>
			{[-0.59, 0.59].flatMap((x) =>
				[-0.58, 0.58].map((z) => (
					<group key={`${x}${z}`}>
						<Beveled
							at={[x, -0.04, z]}
							size={[0.4, 0.13, 0.4]}
							radius={0.018}
							color="#a3a695"
						/>
						<IBeam
							a={[x, 0.03, z]}
							b={[x, 8.8, z]}
							width={0.14}
							depth={0.13}
							color={steel}
						/>
						{[0.13, 8.7].flatMap((y) =>
							[-0.12, 0.12].map((dx) => (
								<Rod
									key={`${y}${dx}`}
									a={[x + dx, y - 0.03, z - 0.1]}
									b={[x + dx, y + 0.035, z - 0.1]}
									radius={0.022}
									color="#c3bfa1"
								/>
							)),
						)}
					</group>
				)),
			)}
			{Array.from({ length: 12 }, (_, i) => {
				const y = 0.15 + i * 0.71;
				return (
					<group key={i}>
						{[-0.58, 0.58].map((z) => (
							<group key={z}>
								<Beam
									a={[-0.59, y, z]}
									b={[0.59, y, z]}
									width={0.065}
									color={steel}
								/>
								<Beam
									a={[-0.59, y, z]}
									b={[0.59, y + 0.71, z]}
									width={0.037}
									depth={0.027}
									color={steel}
								/>
								<Beam
									a={[0.59, y, z]}
									b={[-0.59, y + 0.71, z]}
									width={0.037}
									depth={0.027}
									color={steel}
								/>
							</group>
						))}
						{[-0.59, 0.59].map((x) => (
							<group key={x}>
								<Beam
									a={[x, y, -0.58]}
									b={[x, y, 0.58]}
									width={0.065}
									color={steel}
								/>
								<Beam
									a={[x, y, -0.58]}
									b={[x, y + 0.71, 0.58]}
									width={0.037}
									depth={0.027}
									color={steel}
								/>
								<Beam
									a={[x, y, 0.58]}
									b={[x, y + 0.71, -0.58]}
									width={0.037}
									depth={0.027}
									color={steel}
								/>
								{[-0.58, 0.58].map((z) => (
									<group key={z}>
										<mesh
											position={[x, y, z]}
											rotation={[0, z < 0 ? Math.PI : 0, Math.PI / 4]}
										>
											<boxGeometry args={[0.16, 0.16, 0.025]} />
											<meshStandardMaterial color="#8d9a96" />
										</mesh>
										<Rod
											a={[x, y, z + 0.018]}
											b={[x, y, z + 0.04]}
											radius={0.019}
											color="#b1b4a0"
										/>
									</group>
								))}
							</group>
						))}
					</group>
				);
			})}
			{/* Open grated service landings with toe boards and two-height guardrails. */}
			{Array.from({ length: 7 }, (_, i) => {
				const y = 0.28 + i * 1.36;
				return (
					<group key={`landing${i}`}>
						<Grating y={y} width={1.85} depth={1.9} />
						<Rail a={[-0.93, y, -0.95]} b={[0.93, y, -0.95]} color={rail} />
						<Rail a={[-0.93, y, -0.95]} b={[-0.93, y, 0.9]} color={rail} />
						<Rail a={[0.93, y, -0.95]} b={[0.93, y, 0.6]} color={rail} />
						<Beam
							a={[-0.92, y + 0.045, -0.94]}
							b={[0.92, y + 0.045, -0.94]}
							width={0.075}
							depth={0.016}
							color={rail}
						/>
						{/* Stairs run on the visible seaward face, alternating at every landing. */}
						{i < 6 && (
							<group>
								{Array.from({ length: 11 }, (_, j) => {
									const x = (i % 2 ? 1 : -1) * (-0.74 + j * 0.148),
										yy = y + ((j + 1) * 1.36) / 11;
									return (
										<group key={j}>
											<Beveled
												at={[x, yy, 1.13]}
												size={[0.18, 0.032, 0.43]}
												radius={0.004}
												color="#95a29e"
											/>
											<Beam
												a={[x, yy, 1.36]}
												b={[x, yy + 0.32, 1.36]}
												width={0.015}
												color={rail}
											/>
										</group>
									);
								})}
								{[-1, 1].map((side) => (
									<Beam
										key={side}
										a={[(i % 2 ? 1 : -1) * -0.82, y + 0.02, 1.13 + side * 0.22]}
										b={[(i % 2 ? 1 : -1) * 0.82, y + 1.36, 1.13 + side * 0.22]}
										width={0.055}
										depth={0.035}
										color={steel}
									/>
								))}
								<Beam
									a={[(i % 2 ? 1 : -1) * -0.79, y + 0.34, 1.36]}
									b={[(i % 2 ? 1 : -1) * 0.79, y + 1.7, 1.36]}
									width={0.02}
									color={rail}
								/>
							</group>
						)}
					</group>
				);
			})}
			{/* Rear lift shaft: panels, guide rails, doors, windows and hoist cabinet. */}
			<Beveled
				at={[-0.04, 4.3, -0.78]}
				size={[0.56, 8.3, 0.3]}
				radius={0.025}
				color="#556d7d"
			/>
			{[-0.35, 0.29].map((x) => (
				<IBeam
					key={x}
					a={[x, 0.12, -0.97]}
					b={[x, 8.75, -0.97]}
					width={0.055}
					depth={0.045}
					color="#a5b1aa"
				/>
			))}
			{Array.from({ length: 6 }, (_, i) => (
				<group key={`lift${i}`}>
					<Beveled
						at={[-0.04, 0.78 + i * 1.36, -0.955]}
						size={[0.42, 0.8, 0.025]}
						radius={0.015}
						color="#8b9a9c"
					/>
					<Beam
						a={[-0.04, 0.39 + i * 1.36, -0.975]}
						b={[-0.04, 1.16 + i * 1.36, -0.975]}
						width={0.012}
						color="#425760"
					/>
					<Beveled
						at={[-0.15, 0.91 + i * 1.36, -0.98]}
						size={[0.12, 0.22, 0.02]}
						radius={0.009}
						color="#2b465d"
					/>
				</group>
			))}
			<Beveled
				at={[0, 8.78, -0.7]}
				size={[0.78, 0.45, 0.65]}
				radius={0.035}
				color="#819394"
			/>
			{/* Cable trays and fluid risers have elbows, collars, valves and branch loops. */}
			{Array.from({ length: 5 }, (_, i) => (
				<group key={`riser${i}`}>
					<Rod
						a={[0.76, 0.1, -0.4 + i * 0.14]}
						b={[0.76, 8.58, -0.4 + i * 0.14]}
						radius={i < 2 ? 0.042 : 0.023}
						color={["#b3b4a1", "#9bafad", "#695f4f", "#c3bd9d", "#798f98"][i]}
					/>
					{[0.6, 2.9, 5.4, 8].map((y) => (
						<Beveled
							key={y}
							at={[0.76, y, -0.4 + i * 0.14]}
							size={[0.13, 0.055, 0.12]}
							radius={0.012}
							color="#465b66"
						/>
					))}
					<Curve
						points={[
							[0.76, 8.58, -0.4 + i * 0.14],
							[0.72, 8.7, -0.4 + i * 0.14],
							[0.25, 8.7, -0.4 + i * 0.14],
						]}
						radius={0.025}
						color="#a9b5ab"
					/>
				</group>
			))}
			{[2.7, 5.4, 7.6].map((y, i) => (
				<group key={`arm${y}`}>
					<IBeam
						a={[0.6, y, -0.45]}
						b={[1.38, y, -0.45]}
						width={0.08}
						depth={0.08}
					/>
					<IBeam
						a={[0.6, y, 0.45]}
						b={[1.38, y, 0.45]}
						width={0.08}
						depth={0.08}
					/>
					<Beam a={[0.6, y - 0.45, -0.45]} b={[1.38, y, -0.45]} width={0.04} />
					<Beam a={[0.6, y - 0.45, 0.45]} b={[1.38, y, 0.45]} width={0.04} />
					<Beveled
						at={[0.98, y + 0.05, 0]}
						size={[0.8, 0.07, 0.88]}
						radius={0.02}
						color="#6c8086"
					/>
					<Rail
						a={[0.65, y + 0.09, -0.45]}
						b={[1.38, y + 0.09, -0.45]}
						height={0.29}
						color={rail}
					/>
					<Rail
						a={[0.65, y + 0.09, 0.45]}
						b={[1.38, y + 0.09, 0.45]}
						height={0.29}
						color={rail}
					/>
					<Curve
						points={[
							[0.8, y + 0.18, -0.23],
							[1.1, y + 0.23, -0.23],
							[1.34, y + 0.15, -0.23],
						]}
						radius={0.025 + i * 0.003}
						color="#c3c4ac"
					/>
				</group>
			))}
			<Grating y={8.88} width={2} depth={2} />
			<Rail a={[-1, 8.92, -1]} b={[1, 8.92, -1]} color={rail} />
			<Rail a={[-1, 8.92, 1]} b={[1, 8.92, 1]} color={rail} />
			<Rod
				a={[-0.67, 8.9, -0.7]}
				b={[-0.67, 10.05, -0.7]}
				radius={0.025}
				endRadius={0.008}
				color="#a8b6b3"
			/>
			<mesh position={[-0.67, 9.65, -0.7]}>
				<sphereGeometry args={[0.055, 8, 6]} />
				<meshBasicMaterial color="#ff8a6e" toneMapped={false} />
			</mesh>
		</StaticBatch>
	);
}
/** Only this narrow transporter/umbilical strongback retracts; the service tower stays grounded. */
export function LaunchStrongback() {
	return (
		<StaticBatch>
			{[-0.17, 0.17].map((z) => (
				<IBeam
					key={z}
					a={[0, 0.08, z]}
					b={[0, 8.45, z]}
					width={0.11}
					depth={0.095}
					color="#8a999b"
				/>
			))}
			{Array.from({ length: 16 }, (_, i) => (
				<group key={i}>
					<Beam
						a={[0, i * 0.51, -0.17]}
						b={[0, (i + 1) * 0.51, 0.17]}
						width={0.035}
						color="#82979b"
					/>
					<Beam
						a={[0, i * 0.51, 0.17]}
						b={[0, (i + 1) * 0.51, -0.17]}
						width={0.035}
						color="#82979b"
					/>
					<Rod
						a={[0.12, i * 0.51, -0.2]}
						b={[0.12, i * 0.51, 0.2]}
						radius={0.035}
						color="#b1b6aa"
					/>
				</group>
			))}
			{[-0.11, 0.11].map((z) => (
				<Rod
					key={z}
					a={[0.13, 0.2, z]}
					b={[0.13, 8.2, z]}
					radius={0.022}
					color="#c8c2a1"
				/>
			))}
			{[2.7, 4.8, 6.8, 7.8].map((y) => (
				<group key={y}>
					<IBeam
						a={[0, y, 0]}
						b={[-1.73, y, 2.5]}
						width={0.075}
						depth={0.09}
						color="#9aa9a7"
					/>
					<Beam
						a={[0, y + 0.48, 0]}
						b={[-1.7, y, 2.5]}
						width={0.035}
						color="#768b92"
					/>
					<Curve
						points={[
							[0.12, y + 0.28, 0.11],
							[-0.8, y + 0.35, 1.3],
							[-1.68, y + 0.05, 2.4],
						]}
						radius={0.027}
						color="#b9b59b"
					/>
					<Beveled
						at={[-1.73, y, 2.5]}
						size={[0.13, 0.18, 0.4]}
						radius={0.025}
						color="#6b7c80"
					/>
				</group>
			))}
			<mesh position={[0, 0.14, 0]} rotation={[Math.PI / 2, 0, 0]}>
				<cylinderGeometry args={[0.16, 0.16, 0.64, 16]} />
				<meshStandardMaterial color="#606f75" />
			</mesh>
		</StaticBatch>
	);
}
